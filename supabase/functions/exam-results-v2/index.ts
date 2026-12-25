import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { computeClassStats, type StatsRow } from "../_shared/classStats.ts";
import { examHeaders, readExamBody } from "../_shared/examRequest.ts";

const SIGNED_URL_SECONDS = 300;
const FUNCTION_VERSION = "v2-2026-12-23-practical-outcome";

const sha256 = async (value: string) => {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, "0")).join("");
};

Deno.serve(async (req) => {
  const corsHeaders = examHeaders(req);
  if (corsHeaders instanceof Response) return corsHeaders;
  // Toujours 200 + champ status : supabase.functions.invoke masque le corps des réponses non-2xx
  const reply = (body: Record<string, unknown>) =>
    new Response(JSON.stringify({ ...body, version: FUNCTION_VERSION }), {
      headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
    });

  try {
    const body = await readExamBody(req);
    if (!body) return reply({ status: "invalid" });
    const { dossierNumber, birthDate, accessCode } = body;
    if (Object.keys(body).length !== 3 || typeof dossierNumber !== "string" || dossierNumber.length > 32 || typeof birthDate !== "string" ||
        typeof accessCode !== "string" || accessCode.length > 40) return reply({ status: "invalid" });
    const code = accessCode.replace(/[ -]/g, "").toLowerCase();
    if (!/^[0-9a-f]{20}$/.test(code)) return reply({ status: "invalid" });

    // N° de dossier : chiffres de tête seulement (les convocations d'admission ajoutent un suffixe, ex. 00062036PA1)
    const dossier = String(dossierNumber ?? "").trim().match(/^\d+/)?.[0] ?? "";
    if (dossier.length < 5 || dossier.length > 10 || !/^\d{4}-\d{2}-\d{2}$/.test(String(birthDate ?? ""))) {
      return reply({ status: "invalid" });
    }
    const birth = new Date(birthDate + "T00:00:00Z");
    if (!Number.isFinite(birth.valueOf()) || birth.toISOString().slice(0, 10) !== birthDate) {
      return reply({ status: "invalid" });
    }
    const normalizedDossier = dossier.padStart(8, "0");

    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!
    );

    const ip = req.headers.get("cf-connecting-ip")
      || req.headers.get("x-forwarded-for")?.split(",")[0].trim()
      || "unknown";
    const ipHash = await sha256(`exam-result-lookup:${ip}`);
    // Aucun résultat ni document avant validation du code. Aucun jeton en clair en base.
    const sessionToken = Array.from(crypto.getRandomValues(new Uint8Array(32)),
      (b) => b.toString(16).padStart(2, "0")).join("");
    const tokenHash = await sha256(sessionToken);
    const { data: resultId, error: loginError } = await supabaseAdmin.rpc("open_exam_session", {
      p_dossier: normalizedDossier,
      p_birth_date: birthDate,
      p_code_hash: await sha256(code),
      p_token_hash: tokenHash,
      p_ip_hash: ipHash,
    });
    if (loginError) throw loginError;
    if (resultId === "rate_limited") return reply({ status: "rate_limited", retryAfterMinutes: 60 });
    if (typeof resultId !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/.test(resultId)) {
      return reply({ status: "not_found" });
    }

    const today = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Paris" });
    const { data: rows, error } = await supabaseAdmin
      .from("exam_results")
      .select("id, session_label, civility, full_name, exam_type, department, exam_date, global_score, result, subjects, comment, attestation_path, dossier_number")
      .eq("id", resultId)
      .eq("dossier_number", normalizedDossier)
      .eq("birth_date", birthDate)
      .eq("is_published", true)
      .gte("expires_at", today)
      .order("exam_date", { ascending: false });

    if (error) throw error;

    if (rows?.length !== 1 || rows[0].id !== resultId || rows[0].dossier_number !== normalizedDossier) {
      return reply({ status: "not_found" });
    }

    const { data: documents, error: documentsError } = await supabaseAdmin
      .from("student_documents")
      .select("title, description, file_path, audience, exam_categories")
      .eq("is_published", true)
      .order("sort_order")
      .order("created_at");

    // Examen pratique (date, heure, lieu) des résultats admis
    if (documentsError) throw documentsError;
    const { data: practicals, error: practicalsError } = await supabaseAdmin
      .from("practical_exams")
      .select("exam_result_id, exam_date, exam_time, department, location, notes, convocation_path, admitted, result_path")
      .in("exam_result_id", rows.map((r) => r.id));

    if (practicalsError) throw practicalsError;

    // Statistiques anonymes de la classe : tous les résultats publiés des mêmes sessions
    const { data: sessionRows, error: statsError } = await supabaseAdmin
      .from("exam_results")
      .select("session_label, exam_type, global_score, result, subjects")
      .in("session_label", [...new Set(rows.map((r) => r.session_label))])
      .eq("is_published", true)
      .gte("expires_at", today);
    if (statsError) console.error("exam-results-v2: statistiques indisponibles");

    const results = await Promise.all(rows.map(async ({ id, attestation_path, ...row }) => {
      let attestationUrl: string | null = null;
      if (attestation_path) {
        const { data: signed } = await supabaseAdmin.storage
          .from("exam-attestations")
          .createSignedUrl(attestation_path, SIGNED_URL_SECONDS, {
            download: `Attestation_admissibilite_${row.dossier_number}.pdf`,
          });
        attestationUrl = signed?.signedUrl ?? null;
      }

      // Documents pédagogiques ciblés : public (admis / non admis) et catégorie (TAXI, VTC, VMDTR)
      const category = row.exam_type.trim().split(/\s+/)[0]?.toUpperCase() ?? "";
      const matching = (documents ?? []).filter((d) =>
        (d.audience === "all" || d.audience === row.result)
        && (!d.exam_categories?.length || d.exam_categories.includes(category))
      );
      const docs = (await Promise.all(matching.map(async (d) => {
        const fileName = d.file_path.split("/").pop() ?? "document.pdf";
        const { data: signed } = await supabaseAdmin.storage
          .from("exam-attestations")
          .createSignedUrl(d.file_path, SIGNED_URL_SECONDS, { download: fileName });
        return signed?.signedUrl ? { title: d.title, description: d.description, url: signed.signedUrl } : null;
      }))).filter(Boolean);

      const practical = row.result === "admis" ? (practicals ?? []).find((p) => p.exam_result_id === id) : null;
      let convocationUrl: string | null = null;
      if (practical?.convocation_path) {
        const { data: signed } = await supabaseAdmin.storage
          .from("exam-attestations")
          .createSignedUrl(practical.convocation_path, SIGNED_URL_SECONDS, {
            download: `Convocation_examen_pratique_${row.dossier_number}.pdf`,
          });
        convocationUrl = signed?.signedUrl ?? null;
      }
      // Attestation d'aptitude ou relevé de la CMA, seulement si la décision est saisie
      const outcome = practical?.admitted === true ? "admis" : practical?.admitted === false ? "non_admis" : null;
      let resultDocumentUrl: string | null = null;
      if (outcome && practical?.result_path) {
        const { data: signed } = await supabaseAdmin.storage
          .from("exam-attestations")
          .createSignedUrl(practical.result_path, SIGNED_URL_SECONDS, {
            download: `Resultat_epreuve_pratique_${row.dossier_number}.pdf`,
          });
        resultDocumentUrl = signed?.signedUrl ?? null;
      }
      const practicalExam = practical
        ? { exam_date: practical.exam_date, exam_time: practical.exam_time, department: practical.department, location: practical.location, notes: practical.notes, convocationUrl, outcome, admitted: outcome === "admis", resultDocumentUrl }
        : null;

      // Optionnelles : une erreur de calcul ne doit pas empêcher l'affichage du résultat
      let classStats = null;
      try {
        classStats = sessionRows ? computeClassStats(sessionRows as StatsRow[], row) : null;
      } catch {
        console.error("exam-results-v2: calcul indisponible");
      }

      return { ...row, attestationUrl, documents: docs, practicalExam, classStats };
    }));

    // La session peut avoir été fermée ou remplacée pendant la signature.
    const { data: active, error: checkError } = await supabaseAdmin.rpc("exam_session_active", {
      p_result_id: resultId, p_token_hash: tokenHash,
    });
    if (checkError) throw checkError;
    if (active !== true) return reply({ status: "not_found" });
    return reply({ status: "found", results, sessionToken });
  } catch {
    console.error("exam-results-v2: consultation indisponible");
    return reply({ status: "error" });
  }
});
