import { isSitePreview } from "@/lib/sitePreview";
import { useCallback, useEffect, useRef, useState } from "react";
import { Helmet } from "react-helmet-async";
import {
  CheckCircle2, XCircle, Download, Loader2, Search, ShieldCheck, ArrowRight, CalendarDays, Phone, AlertTriangle, FileText,
  MapPin, Clock, IdCard, Mail,
} from "lucide-react";
import Layout from "@/components/layout/Layout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import DrivingPlanner, { type PlannerAccess } from "@/components/resultats/DrivingPlanner";
import { metierOf } from "@/lib/cartePro";
import ClassStatsPanel, { type ClassStats } from "@/components/resultats/ClassStatsPanel";
import {
  frDateToIso, isoDateToFr, formatScore, normalizeDossier, type ExamSubject, type ExamResultStatus,
} from "@/lib/examResults";

interface PublicExamResult {
  session_label: string;
  civility: string | null;
  full_name: string;
  exam_type: string;
  department: string | null;
  exam_date: string | null;
  global_score: number | null;
  result: ExamResultStatus;
  subjects: ExamSubject[];
  comment: string | null;
  dossier_number: string;
  attestationUrl: string | null;
  documents?: { title: string; description: string | null; url: string }[];
  practicalExam?: {
    exam_date: string;
    exam_time: string | null;
    department: string | null;
    location: string | null;
    notes: string | null;
    convocationUrl?: string | null;
    /** Décision de l'épreuve pratique ; null ou absent : pas encore connue */
    outcome?: "admis" | "non_admis" | null;
    /** Ancien serveur. Seulement true constitue une décision. */
    admitted?: boolean;
    resultDocumentUrl?: string | null;
  } | null;
  /** null : groupe trop petit ; undefined : ancienne version de la fonction */
  classStats?: ClassStats | null;
}

type LookupState =
  | { status: "idle" | "loading" }
  | { status: "found"; results: PublicExamResult[]; sessionToken: string; expiresAt: number }
  | { status: "not_found" | "rate_limited" | "error" | "invalid" | "expired" };

/** Saisie guidée JJ/MM/AAAA */
const formatBirthInput = (value: string) => {
  const digits = value.replace(/\D/g, "").slice(0, 8);
  return [digits.slice(0, 2), digits.slice(2, 4), digits.slice(4)].filter(Boolean).join("/");
};

/** « mardi 1 décembre 2026 » → « Mardi 1 décembre 2026 » */
const longDate = (iso: string) => {
  const label = new Date(`${iso}T12:00:00`).toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
  return (label.charAt(0).toUpperCase() + label.slice(1)).replace(/ 1 /, " 1er ");
};

type StudentDocument = NonNullable<PublicExamResult["documents"]>[number];

/** Admissible sans convocation pratique : on attend la CMA ; la fiche pratique est à réviser dès maintenant. */
const AwaitingConvocationNotice = ({ documents }: { documents: StudentDocument[] }) => (
  <section
    aria-labelledby="info-importante"
    className="rounded-xl border-2 border-amber-500 bg-amber-50 p-4 sm:p-5 space-y-4"
  >
    <h3 id="info-importante" className="flex items-center gap-2 text-lg font-bold text-amber-800">
      <AlertTriangle className="w-5 h-5 shrink-0" aria-hidden /> Information importante
    </h3>
    <div className="space-y-2 text-foreground">
      <p>
        Nous attendons de recevoir de la CMA <strong>votre convocation à l'épreuve pratique (conduite)</strong>.
      </p>
      <p>
        Dès sa réception, nous l'ajouterons sur cette page et <strong>nous vous proposerons vos heures de formation à la conduite</strong>.
        Revenez consulter cette page avec votre code confidentiel.
      </p>
    </div>
    <div className="rounded-lg bg-white border-2 border-primary/40 p-3 sm:p-4 space-y-3">
      <span className="inline-block rounded-full bg-primary px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary-foreground">
        À réviser dès maintenant
      </span>
      <p className="text-lg font-semibold text-foreground">
        En attendant : téléchargez votre fiche de l'épreuve pratique et révisez-la.
      </p>
      <p className="text-sm text-muted-foreground">
        Barème, déroulé de l'épreuve, devis et facture, adresses à connaître : tout ce que le jury attend le jour J.
      </p>
      {documents.length > 0 ? (
        <div className="flex flex-col gap-2">
          {documents.map((d) => (
            <Button key={d.title} asChild size="lg" className="h-auto w-full px-4 py-3 justify-start whitespace-normal text-left">
              <a href={d.url} download>
                <Download className="w-5 h-5 shrink-0" aria-hidden />
                <span className="flex-1">
                  <span className="block font-semibold">Télécharger : {d.title}</span>
                  {d.description && <span className="block text-xs font-normal opacity-90">{d.description}</span>}
                </span>
              </a>
            </Button>
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">
          Votre fiche sera bientôt disponible ici. Une question ? Appelez-nous au 01 88 75 05 55.
        </p>
      )}
    </div>
  </section>
);

const ResultCard = ({ r, planner }: { r: PublicExamResult; planner: PlannerAccess }) => {
  const admis = r.result === "admis";
  // null = la fonction confirme qu'aucune date n'est saisie ; undefined = ancienne fonction (information inconnue)
  const awaitingConvocation = admis && r.practicalExam === null;
  const practice = r.practicalExam;
  const examTime = practice?.exam_time?.slice(0, 5);
  const practicalPassed = admis && (practice?.outcome === "admis" ||
    (practice?.outcome === undefined && practice?.admitted === true));
  const practicalFailed = admis && r.practicalExam?.outcome === "non_admis";
  const practicalDecided = practicalPassed || practicalFailed;
  const positive = admis && !practicalFailed;
  const metier = metierOf(r.exam_type);
  const classSubjects = r.classStats?.subjects ?? {};
  const showClassAverages = r.subjects.some((s) => classSubjects[s.code]);
  return (
    <article className={`rounded-2xl border-2 bg-white shadow-sm overflow-hidden ${positive ? "border-green-500" : "border-[#E6D3A3]"}`}>
      <header className={`px-6 py-5 flex flex-wrap sm:flex-nowrap items-start gap-4 ${positive ? "bg-green-50" : "bg-[#FBF5E6]"}`}>
        {positive
          ? <CheckCircle2 className="w-10 h-10 text-green-600 shrink-0" aria-hidden />
          : <XCircle className="w-10 h-10 text-[#B98A2E] shrink-0" aria-hidden />}
        <div>
          <p className="text-sm text-muted-foreground">{r.exam_type} · Session {r.session_label}</p>
          <h2 className={`text-2xl font-bold ${positive ? "text-green-700" : "text-[#7A5A14]"}`}>
            {practicalPassed ? "Admis à l'examen" : practicalFailed ? "Non admis à l'épreuve pratique" : admis ? "Admissible" : "Non admissible"}
          </h2>
          <p className="text-foreground mt-1">
            {r.civility} {r.full_name} — dossier n° {r.dossier_number}
          </p>
        </div>
        <div className="w-full sm:w-auto sm:ml-auto sm:text-right shrink-0">
          <p className="text-xs uppercase tracking-wide text-muted-foreground">{practicalDecided ? "Note théorique" : "Note globale"}</p>
          <p className="text-3xl font-bold text-foreground">{formatScore(r.global_score)}<span className="text-base font-normal">/20</span></p>
        </div>
      </header>

      <div className="px-6 py-5 space-y-5">
        {practicalPassed && r.practicalExam ? (
          <div className="rounded-xl border-2 border-green-600 bg-green-50 p-4 sm:p-5">
            <p className="flex items-center gap-2 text-lg font-bold text-green-700">
              <CheckCircle2 className="w-5 h-5 shrink-0" aria-hidden /> Épreuve pratique réussie
            </p>
            <p className="text-foreground mt-2">
              Félicitations ! Vous avez réussi l'épreuve pratique du {isoDateToFr(r.practicalExam.exam_date)}, après les épreuves théoriques
              {r.exam_date ? ` du ${isoDateToFr(r.exam_date)}` : ""}. Vous êtes admis à l'examen.
            </p>
            {r.practicalExam.resultDocumentUrl && (
              <>
                <Button asChild size="lg" className="mt-4 h-auto min-h-11 py-3 whitespace-normal bg-green-600 hover:bg-green-700">
                  <a href={r.practicalExam.resultDocumentUrl} download>
                    <Download className="w-4 h-4 mr-2 shrink-0" /> Télécharger mon attestation d'aptitude (PDF)
                  </a>
                </Button>
              </>
            )}
            {metier ? (
              <a
                href={`/ma-carte-professionnelle?metier=${metier}`}
                target="_blank"
                rel="noopener"
                className="mt-4 flex items-center gap-4 rounded-xl bg-[#123a2c] p-4 text-white transition-colors hover:bg-[#1b4d3b]"
              >
                <IdCard className="w-8 h-8 shrink-0 text-[#f4d28a]" aria-hidden />
                <span className="flex-1">
                  <span className="block text-lg font-bold">Demander ma carte professionnelle</span>
                  <span className="block text-sm text-white/85">Les documents à préparer et la démarche, étape par étape.</span>
                </span>
                <ArrowRight className="w-5 h-5 shrink-0" aria-hidden />
              </a>
            ) : (
              <p className="text-sm text-muted-foreground mt-3">
                Prochaine étape : demandez votre carte professionnelle à la préfecture. Le site à utiliser est indiqué sur l'attestation.
              </p>
            )}
            <p className="text-sm text-muted-foreground mt-2">Une question sur vos démarches ? Appelez l'école au 01 88 75 05 55.</p>
          </div>
        ) : practicalFailed && r.practicalExam ? (
          <div className="rounded-xl border-2 border-[#E6D3A3] bg-[#FBF5E6] p-4 sm:p-5">
            <p className="text-foreground">
              Vous n'avez pas réussi l'épreuve pratique du {isoDateToFr(r.practicalExam.exam_date)}. Vous pouvez vous réinscrire à
              cette épreuve : nous vous accompagnons pour la préparer.
            </p>
            <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3 mt-4">
              {r.practicalExam.resultDocumentUrl && (
                <Button asChild size="lg">
                  <a href={r.practicalExam.resultDocumentUrl} download>
                    <Download className="w-4 h-4 mr-2" /> Télécharger mon résultat (PDF)
                  </a>
                </Button>
              )}
              <Button asChild size="lg" variant="outline">
                <a href="/contact">
                  Être rappelé pour me réinscrire <ArrowRight className="w-4 h-4 ml-2" />
                </a>
              </Button>
            </div>
          </div>
        ) : admis ? (
          <p className="text-foreground">
            Félicitations ! Vous avez réussi les épreuves théoriques
            {r.exam_date ? ` du ${isoDateToFr(r.exam_date)}` : ""}. Vous êtes admissible à l'épreuve pratique.{" "}
            {planner.demoStartsAt ? "Les dates affichées sont fictives." : "La CMA vous enverra votre convocation."}
          </p>
        ) : (
          <p className="text-foreground">
            Vous n'avez pas obtenu l'admissibilité cette fois-ci{r.comment ? ` (${r.comment.charAt(0).toLowerCase()}${r.comment.slice(1)})` : ""}.
            Ce n'est qu'une étape : nous vous accompagnons pour la prochaine session.
          </p>
        )}

        {awaitingConvocation && <AwaitingConvocationNotice documents={r.documents ?? []} />}

        {r.subjects.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted-foreground border-b">
                  <th className="py-2 pr-3 font-medium">Épreuve</th>
                  <th className="py-2 px-2 font-medium text-center">Coef.</th>
                  <th className="py-2 pl-2 font-medium text-right">Note</th>
                  {showClassAverages && <th className="hidden sm:table-cell py-2 pl-3 font-medium text-right whitespace-nowrap">Moy. classe</th>}
                </tr>
              </thead>
              <tbody>
                {r.subjects.map((s) => {
                  const eliminated = s.score < s.eliminatory_below;
                  return (
                    <tr key={s.code} className={`border-b last:border-0 ${eliminated ? "bg-[#FBF5E6]" : ""}`}>
                      <td className="py-2 pr-3">
                        <span className="font-medium">{s.code}</span> – {s.label}
                        {eliminated && (
                          <span className="block text-xs text-[#7A5A14]">
                            Note éliminatoire (inférieure à {s.eliminatory_below}/20)
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2 text-center">{s.coefficient}</td>
                      <td className={`py-2 pl-2 text-right font-semibold ${eliminated ? "text-[#7A5A14]" : ""}`}>
                        {formatScore(s.score)}/20
                        {classSubjects[s.code] && (
                          <span className="sm:hidden block text-xs font-normal text-muted-foreground whitespace-nowrap">
                            classe : {formatScore(classSubjects[s.code].average)}
                          </span>
                        )}
                      </td>
                      {showClassAverages && (
                        <td className="hidden sm:table-cell py-2 pl-3 text-right text-muted-foreground">
                          {classSubjects[s.code] ? `${formatScore(classSubjects[s.code].average)}/20` : "—"}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {admis ? (
          <div className="flex flex-col sm:flex-row gap-3">
            {r.attestationUrl ? (
              <Button asChild size="lg" variant={practicalDecided ? "outline" : "default"} className={practicalDecided ? "" : "bg-green-600 hover:bg-green-700"}>
                <a href={r.attestationUrl} download>
                  <Download className="w-4 h-4 mr-2" /> {practicalDecided ? "Mon attestation d'admissibilité (PDF)" : "Télécharger mon attestation (PDF)"}
                </a>
              </Button>
            ) : (
              <p className="text-sm text-muted-foreground">
                {planner.demoStartsAt ? "Aucune attestation réelle dans cet aperçu." : "Votre attestation sera disponible prochainement sur cette page."}
              </p>
            )}
          </div>
        ) : (
          <div className="flex flex-col sm:flex-row sm:flex-wrap gap-3">
            <Button asChild size="lg">
              <a href="/calendrier-examens">
                <CalendarDays className="w-4 h-4 mr-2" /> Voir la prochaine session
              </a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="/contact">
                Être rappelé pour me réinscrire <ArrowRight className="w-4 h-4 ml-2" />
              </a>
            </Button>
            {r.attestationUrl && (
              <Button asChild size="lg" variant="ghost">
                <a href={r.attestationUrl} download>
                  <Download className="w-4 h-4 mr-2" /> Mon attestation (PDF)
                </a>
              </Button>
            )}
          </div>
        )}

        {admis && r.practicalExam && !practicalDecided && (
          <div className="rounded-xl border-2 border-green-600 bg-white p-4">
            <p className="text-sm font-semibold text-green-700 flex items-center gap-2">
              <CalendarDays className="w-4 h-4" aria-hidden /> Votre examen pratique
            </p>
            <p className="text-xl font-bold text-foreground mt-1">
              {longDate(r.practicalExam.exam_date)}
              {examTime && (
                <> <time dateTime={examTime} className="whitespace-nowrap">à {examTime.replace(":", " h ")}</time></>
              )}
            </p>
            <p className="text-sm text-muted-foreground mt-1">
              <MapPin className="w-3.5 h-3.5 inline mr-1 -mt-0.5" aria-hidden />
              {r.practicalExam.location || "Lieu indiqué sur votre convocation CMA"}
              {r.practicalExam.department && ` (${r.practicalExam.department})`}
            </p>
            {r.practicalExam.notes && (
              <p className="text-sm text-muted-foreground mt-1">
                <Clock className="w-3.5 h-3.5 inline mr-1 -mt-0.5" aria-hidden />{r.practicalExam.notes}
              </p>
            )}
            {r.practicalExam.convocationUrl && (
              <Button asChild size="sm" className="mt-3 bg-green-600 hover:bg-green-700">
                <a href={r.practicalExam.convocationUrl} download>
                  <Download className="w-4 h-4 mr-2" /> Télécharger ma convocation (PDF)
                </a>
              </Button>
            )}
            <p className="text-xs text-muted-foreground mt-2">
              Seule votre convocation CMA fait foi : vérifiez-la avant le jour de l'examen.
            </p>
          </div>
        )}

        {r.classStats && <ClassStatsPanel stats={r.classStats} score={r.global_score} />}

        {!awaitingConvocation && !practicalPassed && r.documents && r.documents.length > 0 && (
          <div className="space-y-2">
            <p className="font-semibold text-sm">{admis ? "Pour préparer l'épreuve pratique" : "Pour retravailler avant la prochaine session"}</p>
            {r.documents.map((d) => (
              <a
                key={d.title}
                href={d.url}
                download
                className="flex items-start gap-3 rounded-lg border p-3 hover:border-primary hover:bg-muted/40 transition-colors"
              >
                <FileText className="w-5 h-5 text-primary shrink-0 mt-0.5" aria-hidden />
                <span className="flex-1">
                  <span className="block font-medium">{d.title}</span>
                  {d.description && <span className="block text-sm text-muted-foreground">{d.description}</span>}
                </span>
                <Download className="w-4 h-4 text-muted-foreground shrink-0 mt-1" aria-hidden />
              </a>
            ))}
          </div>
        )}

        {admis && !awaitingConvocation && !practicalDecided && <DrivingPlanner {...planner} />}
      </div>
    </article>
  );
};

const SESSION_MS = 10 * 60 * 1000;

// Créé uniquement dans l’aperçu. Ces données ne sont jamais envoyées au serveur.
function createDemo() {
  const birth = "01/01/1990";
  const dossier = "00000001";
  const code = crypto.randomUUID().replace(/-/g, "").slice(0, 20);
  const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  return {
    dossier, birth, code,
    startsAt: day(5) + "T10:00:00Z",
    result: {
      session_label: "de démonstration", civility: null, full_name: "Élève fictif", exam_type: "VTC",
      department: null, exam_date: null, global_score: 15, result: "admis", subjects: [], comment: null,
      dossier_number: dossier, attestationUrl: null, documents: [],
      practicalExam: { exam_date: day(9), exam_time: "14:00", department: null, location: "Lieu fictif", notes: null },
    } satisfies PublicExamResult,
  };
}

// En cas de fermeture du navigateur, la révocation peut ne pas aboutir.
// La durée de validité est aussi limitée côté serveur.
const revoke = async (sessionToken: string) => {
  try {
    await supabase.functions.invoke("driving-booking", { body: { action: "logout", sessionToken } });
  } catch {
    // La fermeture locale ne dépend pas du réseau.
  }
};

export function ResultsPanel() {
  const [demo] = useState(() => isSitePreview() ? createDemo() : null);
  const [dossier, setDossier] = useState("");
  const [birth, setBirth] = useState("");
  const [code, setCode] = useState("");
  const [state, setState] = useState<LookupState>({ status: "idle" });
  const [mail, setMail] = useState<"idle" | "loading" | "sent" | "invalid" | "rate_limited" | "error">("idle");
  const requestId = useRef(0);

  const activeToken = useRef<string | null>(null);
  const invalidate = useCallback(() => {
    requestId.current++;
    const token = activeToken.current;
    activeToken.current = null;
    if (token) void revoke(token);
  }, []);

  const closeSession = useCallback((status: "idle" | "expired" = "idle") => {
    invalidate();
    setCode("");
    setMail("idle");
    setBirth("");
    setDossier("");
    setState({ status });
  }, [invalidate]);
  const expire = useCallback(() => closeSession("expired"), [closeSession]);

  useEffect(() => {
    // Une page restaurée depuis le cache de navigation ne doit pas montrer les résultats.
    const clear = () => closeSession();
    window.addEventListener("pagehide", clear);
    return () => {
      invalidate();
      window.removeEventListener("pagehide", clear);
    };
  }, [closeSession, invalidate]);

  const expiresAt = state.status === "found" ? state.expiresAt : null;
  useEffect(() => {
    if (!expiresAt) return;
    const check = () => { if (Date.now() >= expiresAt) expire(); };
    const timer = window.setTimeout(expire, Math.max(0, expiresAt - Date.now()));
    document.addEventListener("visibilitychange", check);
    window.addEventListener("focus", check);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", check);
      window.removeEventListener("focus", check);
    };
  }, [expiresAt, expire]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state.status === "loading") return;
    const birthDate = frDateToIso(birth);
    const dossierNumber = normalizeDossier(dossier);
    const accessCode = code.replace(/[\s-]/g, "").toLowerCase();
    if (dossierNumber.length < 5 || dossierNumber.length > 10 || !birthDate || !/^[a-f0-9]{20}$/.test(accessCode)) {
      setState({ status: "invalid" });
      return;
    }
    const current = ++requestId.current;
    const deadline = Date.now() + SESSION_MS;
    setState({ status: "loading" });
    setCode("");
    if (demo) {
      if (birth === demo.birth && dossierNumber === demo.dossier && accessCode === demo.code) {
        setDossier("");
        setBirth("");
        setState({ status: "found", results: [demo.result], sessionToken: "", expiresAt: deadline });
      } else {
        setState({ status: "not_found" });
      }
      return;
    }
    try {
      const { data, error } = await supabase.functions.invoke("exam-results-v2", {
        body: { dossierNumber, birthDate, accessCode },
      });
      const validToken = !error && data?.status === "found" && typeof data.sessionToken === "string"
        && /^[a-f0-9]{64}$/i.test(data.sessionToken);
      if (current !== requestId.current || Date.now() >= deadline) {
        if (validToken) void revoke(data.sessionToken);
        if (current === requestId.current) expire();
        return;
      }
      // L'accès est contrôlé par le serveur. Refuser aussi une réponse ancienne
      // ou incohérente avant d'afficher les notes ou d'ouvrir la conduite.
      if (validToken && Array.isArray(data.results) && data.results.length === 1 &&
          data.results[0]?.dossier_number === dossierNumber.padStart(8, "0") &&
          Array.isArray(data.results[0].subjects)) {
        activeToken.current = data.sessionToken;
        setDossier("");
        setBirth("");
        setState({ status: "found", results: data.results, sessionToken: data.sessionToken, expiresAt: deadline });
      } else if (!error && ["invalid", "not_found", "rate_limited"].includes(data?.status)) {
        setState({ status: data.status });
      } else {
        if (validToken) void revoke(data.sessionToken);
        setState({ status: "error" });
      }
    } catch {
      if (current === requestId.current) setState({ status: "error" });
    }
  };

  const requestCode = async () => {
    if (mail === "loading") return;
    const birthDate = frDateToIso(birth);
    const dossierNumber = normalizeDossier(dossier);
    if (dossierNumber.length < 5 || dossierNumber.length > 10 || !birthDate) {
      setMail("invalid");
      return;
    }
    setMail("loading");
    if (demo) {
      setMail("sent");
      return;
    }
    try {
      const { data, error } = await supabase.functions.invoke("send-exam-code", { body: { dossierNumber, birthDate } });
      setMail(!error && ["sent", "invalid", "rate_limited"].includes(data?.status) ? data.status : "error");
    } catch {
      setMail("error");
    }
  };
  // Même message que le dossier existe ou non.
  const mailMessages: Partial<Record<typeof mail, string>> = {
    sent: demo ? "Aperçu : aucun e-mail n’est envoyé."
      : "Si ces informations correspondent à votre dossier, votre code arrive dans quelques minutes, à l’adresse e-mail que vous avez donnée à l’école. Regardez aussi dans les courriers indésirables. Rien reçu ? Attendez 10 minutes avant de recommencer, ou appelez-nous.",
    invalid: "Remplissez d’abord votre numéro de dossier et votre date de naissance (JJ/MM/AAAA).",
    rate_limited: "Trop de demandes. Réessayez dans une heure ou appelez-nous.",
    error: "L’envoi est momentanément indisponible. Réessayez dans quelques minutes.",
  };

  const messages: Partial<Record<LookupState["status"], string>> = {
    invalid: "Vérifiez votre numéro de dossier, votre date de naissance (JJ/MM/AAAA) et les 20 caractères de votre code.",
    not_found: demo ? "Utilisez le bouton « Utiliser le dossier fictif » pour tester le parcours." : "Accès impossible. Vérifiez vos trois informations ou demandez un nouveau code par e-mail.",
    expired: "Votre accès a pris fin. Saisissez à nouveau vos informations pour consulter vos résultats.",
    rate_limited: "Trop de tentatives. Réessayez dans une heure ou appelez-nous.",
    error: "Le service est momentanément indisponible. Réessayez dans quelques minutes.",
  };
  const message = messages[state.status];

  return (
    <div className="pt-results">
          {demo && (
            <section aria-label="Simulation de résultats" className="mt-5 rounded-2xl bg-[#123a2c] px-5 py-4 text-white">
              <h2 className="font-bold text-[#f4d28a]">Aperçu · Dossier fictif</h2>
              <p className="mt-1 text-sm">Aucun envoi, aucune réservation réelle. Utilisez uniquement les données d’essai.</p>
              {state.status !== "found" && (
                <Button type="button" className="mt-3 h-auto whitespace-normal bg-[#f4d28a] text-[#123a2c] hover:bg-[#ffdfa0]" onClick={() => {
                  setDossier(demo.dossier);
                  setBirth(demo.birth);
                  setCode(demo.code);
                  setState({ status: "idle" });
                }}>Utiliser le dossier fictif</Button>
              )}
            </section>
          )}

          {state.status === "found" ? (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-muted-foreground">Vos résultats se ferment automatiquement après 10 minutes.</p>
              <Button type="button" variant="outline" onClick={() => closeSession()}>Quitter mes résultats</Button>
            </div>
          ) : (
            <form onSubmit={onSubmit} autoComplete="off" className="mt-8 bg-white rounded-2xl shadow-sm border p-5 sm:p-6 grid gap-5 sm:grid-cols-2 sm:items-end">
              <div className="space-y-2">
                <Label htmlFor="dossier">N° de dossier CMA</Label>
                <Input
                  id="dossier"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="00012345"
                  maxLength={14}
                  value={dossier}
                  onChange={(e) => setDossier(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, ""))}
                  disabled={state.status === "loading"}
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="birth">Date de naissance</Label>
                <Input
                  id="birth"
                  inputMode="numeric"
                  autoComplete="off"
                  placeholder="JJ/MM/AAAA"
                  value={birth}
                  onChange={(e) => setBirth(formatBirthInput(e.target.value))}
                  disabled={state.status === "loading"}
                  required
                />
              </div>
              <div className="sm:col-span-2 rounded-xl border border-[#E6D3A3] bg-[#FBF5E6] p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-foreground"><strong>Pas encore de code ?</strong> Recevez-le tout de suite par e-mail.</p>
                  <Button type="button" variant="outline" className="h-auto min-h-11 shrink-0 whitespace-normal border-[#123a2c] py-2 text-[#123a2c]" onClick={requestCode} disabled={mail === "loading" || state.status === "loading"}>
                    {mail === "loading" ? <Loader2 className="w-4 h-4 mr-2 shrink-0 animate-spin" aria-hidden /> : <Mail className="w-4 h-4 mr-2 shrink-0" aria-hidden />}
                    Recevoir mon code par e-mail
                  </Button>
                </div>
                <p role="status" className={mailMessages[mail] ? "mt-3 text-sm text-foreground" : "sr-only"}>{mailMessages[mail]}</p>
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="access-code">Code confidentiel de l’école</Label>
                <Input
                  id="access-code"
                  type="password"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="none"
                  spellCheck={false}
                  maxLength={64}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  aria-describedby="code-help"
                  disabled={state.status === "loading"}
                  required
                />
                <p id="code-help" className="text-sm text-muted-foreground">
                  {demo ? "Le bouton ci-dessus remplit les trois champs avec des informations fictives." :
                    "Copiez les 20 caractères reçus par e-mail, avec ou sans tirets. Le code reste valable 30 jours au maximum."}
                </p>
              </div>
              <div className="sm:col-span-2 flex flex-col-reverse sm:flex-row sm:items-center gap-4">
                <p className="text-sm text-muted-foreground flex items-start gap-2">
                  <ShieldCheck className="w-5 h-5 shrink-0 text-green-700" aria-hidden />
                  Le numéro de dossier figure en haut à droite de votre convocation CMA. Gardez votre code secret.
                </p>
                <Button type="submit" size="lg" className="bg-[#123a2c] text-white hover:bg-[#22513d]" disabled={state.status === "loading"}>
                  {state.status === "loading"
                    ? <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    : <Search className="w-4 h-4 mr-2" />}
                  Voir mon résultat
                </Button>
              </div>
            </form>
          )}

          <div className="mt-8 space-y-6" aria-live="polite">
            {message && (
              <div className="flex items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-amber-900">
                <AlertTriangle className="w-5 h-5 shrink-0 mt-0.5" aria-hidden />
                <p>{message}</p>
              </div>
            )}
            {state.status === "found" && state.results.map((r) => (
              <ResultCard
                key={`${r.session_label}-${r.exam_type}`}
                r={r}
                planner={{ sessionToken: state.sessionToken, onExpired: expire, demoStartsAt: demo?.startsAt }}
              />
            ))}
          </div>

          <p className="mt-10 text-center text-sm text-muted-foreground">
            Une question sur votre résultat ?{" "}
            <a href="tel:+33188750555" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
              <Phone className="w-4 h-4" aria-hidden /> 01 88 75 05 55
            </a>
          </p>
    </div>
  );
}

const Resultats = () => {
  return (
    <Layout>
      <Helmet>
        <title>Mes résultats d'examen | ECOLE T3P</title>
        <meta name="description" content="Consultez votre résultat d'admissibilité à l'examen taxi, VTC ou VMDTR et téléchargez votre attestation." />
        <meta name="robots" content="noindex, nofollow" />
      </Helmet>

      <section
        className="pt-[120px] pb-16 md:pt-[136px] lg:pt-[144px] min-h-[70vh]"
        style={{ background: "linear-gradient(135deg, #FBF8EE 0%, #EEF5F0 100%)" }}
      >
        <div className="container mx-auto px-4 max-w-3xl">
          <h1 className="text-3xl md:text-4xl font-bold text-foreground text-center">Mes résultats d'examen</h1>
          <p className="text-center text-muted-foreground mt-3">
            Épreuves d'admissibilité taxi, VTC et VMDTR passées avec l'ECOLE T3P.
          </p>

          <ResultsPanel />
        </div>
      </section>
    </Layout>
  );
};

export default Resultats;
