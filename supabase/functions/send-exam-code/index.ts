import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { examHeaders, readExamBody } from "../_shared/examRequest.ts";

// Envoie à l'élève son code confidentiel, uniquement à l'adresse saisie par l'école.
// La réponse ne dit jamais si le dossier existe ni à quelle adresse le code est parti.
const FUNCTION_VERSION = "2026-12-23-code-email";
const EMAIL_FROM = "ECOLE T3P <montrouge@ecolet3p.fr>";
const SUBJECT = "Votre code confidentiel – ECOLE T3P";

declare const EdgeRuntime: { waitUntil(promise: Promise<unknown>): void };

const hex = (bytes: Uint8Array) => Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const sha256 = async (value: string) =>
  hex(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value))));

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));

const codeHtml = (fullName: string, code: string) => `<!DOCTYPE html>
<html lang="fr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;font-family:'Segoe UI',Tahoma,Geneva,Verdana,sans-serif;background-color:#f5f5f5;">
  <div style="max-width:600px;margin:0 auto;background-color:#ffffff;">
    <div style="background-color:#123a2c;padding:28px 24px;text-align:center;">
      <p style="color:#ffffff;margin:0;font-size:26px;font-weight:700;">ECOLE T3P</p>
      <p style="color:#f4d28a;margin:8px 0 0;font-size:14px;">Formation Taxi, VTC &amp; VMDTR</p>
    </div>
    <div style="padding:28px 24px;">
      <p style="color:#333;font-size:16px;line-height:1.6;margin:0 0 12px;">Bonjour <strong>${escapeHtml(fullName)}</strong>,</p>
      <p style="color:#333;font-size:16px;line-height:1.6;margin:0;">Voici votre code confidentiel pour ouvrir votre espace résultats :</p>
      <p style="background-color:#FBF5E6;border:1px solid #E6D3A3;border-radius:12px;padding:18px 8px;margin:20px 0;text-align:center;font-family:Consolas,Menlo,monospace;font-size:19px;font-weight:700;color:#123a2c;">${code}</p>
      <ol style="color:#333;font-size:16px;line-height:1.7;padding-left:22px;margin:0 0 20px;">
        <li>Copiez le code ci-dessus.</li>
        <li>Retournez sur <a href="https://ecolet3p.fr/resultats" style="color:#123a2c;font-weight:600;">ecolet3p.fr/resultats</a>.</li>
        <li>Entrez votre numéro de dossier, votre date de naissance et ce code.</li>
      </ol>
      <p style="color:#555;font-size:14px;line-height:1.6;">Ce code est valable 30 jours au maximum et remplace le précédent. Ne le donnez à personne. Si vous n'avez rien demandé, ignorez ce message : personne ne peut voir vos résultats sans ce code.</p>
      <p style="color:#555;font-size:14px;line-height:1.6;">Une question ? Appelez-nous au <a href="tel:+33188750555" style="color:#123a2c;font-weight:600;">01 88 75 05 55</a>.</p>
    </div>
    <div style="background-color:#f8f9fa;padding:20px;text-align:center;border-top:1px solid #eee;">
      <p style="color:#666;margin:0;font-size:13px;">ECOLE T3P · 3 rue Corneille, 92120 Montrouge</p>
    </div>
  </div>
</body></html>`;

Deno.serve(async (req) => {
  const corsHeaders = examHeaders(req);
  if (corsHeaders instanceof Response) return corsHeaders;
  // Toujours 200 + champ status : supabase.functions.invoke masque le corps des réponses non-2xx
  const reply = (status: string) =>
    new Response(JSON.stringify({ status, version: FUNCTION_VERSION }), {
      headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
    });

  try {
    const body = await readExamBody(req);
    if (!body) return reply("invalid");
    const { dossierNumber, birthDate } = body;
    if (Object.keys(body).length !== 2 || typeof dossierNumber !== "string" || dossierNumber.length > 32 ||
        typeof birthDate !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(birthDate)) return reply("invalid");
    const dossier = dossierNumber.trim().match(/^\d+/)?.[0] ?? "";
    const birth = new Date(birthDate + "T00:00:00Z");
    if (dossier.length < 5 || dossier.length > 10 || !Number.isFinite(birth.valueOf()) ||
        birth.toISOString().slice(0, 10) !== birthDate) return reply("invalid");

    // Sans service d'envoi, ne pas remplacer un code qui fonctionne.
    const apiKey = Deno.env.get("RESEND_API_KEY");
    if (!apiKey) return reply("error");

    const supabaseAdmin = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
    const ip = req.headers.get("cf-connecting-ip")
      || req.headers.get("x-forwarded-for")?.split(",")[0].trim()
      || "unknown";
    const code = hex(crypto.getRandomValues(new Uint8Array(10)));
    const { data, error } = await supabaseAdmin.rpc("request_exam_code", {
      p_dossier: dossier.padStart(8, "0"),
      p_birth_date: birthDate,
      p_code_hash: await sha256(code),
      p_ip_hash: await sha256(`send-exam-code:${ip}`),
    });
    if (error) throw error;
    if (data?.status === "rate_limited") return reply("rate_limited");

    if (data?.status === "send") {
      const send = async () => {
        let resendId: string | null = null;
        try {
          const res = await fetch("https://api.resend.com/emails", {
            method: "POST",
            headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
            body: JSON.stringify({
              from: EMAIL_FROM, to: [data.email], subject: SUBJECT,
              html: codeHtml(data.full_name, code.toUpperCase().match(/.{4}/g)!.join("-")),
            }),
          });
          resendId = (await res.json())?.id ?? null;
        } catch {
          console.error("send-exam-code: envoi indisponible");
        }
        // Le journal ne contient jamais le code.
        const { error: logError } = await supabaseAdmin.from("email_logs").insert({
          email_type: "exam_access_code", recipient_email: data.email, subject: SUBJECT,
          status: resendId ? "sent" : "failed", resend_id: resendId,
          error_message: resendId ? null : "Envoi indisponible",
        });
        if (logError) console.error("send-exam-code: journal indisponible");
      };
      // Envoi après la réponse : sa durée ne révèle pas que le dossier existe.
      EdgeRuntime.waitUntil(send());
    }
    return reply("sent");
  } catch {
    console.error("send-exam-code: service indisponible");
    return reply("error");
  }
});
