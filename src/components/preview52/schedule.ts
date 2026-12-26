import rates from "@/data/tarifs.json";
import { parisTime } from "@/lib/parisTime";
import type { PublicSession } from "@/lib/publicSessions";
import type { Job, Project } from "./types";

// Calendrier régional CMA Île-de-France 2027 • dates de début des écrits.
// https://www.cma-idf.fr/outils/examen-t3p-taxi-vtc-vmdtr
// https://drive.google.com/file/d/1f7sWuqbxLcadqn5HqnHpn_LAd26fQ96w/view
// Les dates de cours viennent exclusivement de fetchPublicSessions.
export const exams = [
  { written: "2027-01-26", cutoff: "2026-12-16" },
  { written: "2027-02-23", cutoff: "2027-01-22" },
  { written: "2027-03-30", cutoff: "2027-02-26" },
  { written: "2027-04-27", cutoff: "2027-03-26" },
  { written: "2027-05-25", cutoff: "2027-04-23" },
  { written: "2027-06-29", cutoff: "2027-05-28" },
  { written: "2027-09-28", cutoff: "2027-08-27" },
  { written: "2027-10-26", cutoff: "2027-09-24" },
  { written: "2027-11-16", cutoff: "2027-10-15" },
];

export { parisTime };

export const needsExam = (project: Project) => project.kind === "initial" || project.kind === "bridge";

export function sessionProject(row: PublicSession): Project | undefined {
  const category = row.formations.category;
  if (category === "mobilite-taxi") {
    const title = row.web_title?.trim() || row.formations.title;
    const paris = /\b(?:75|paris)\b/i.test(title);
    const hauts = /\b(?:92|hauts[- ]de[- ]seine)\b/i.test(title);
    // Le lieu de cours ne détermine pas le département de mobilité.
    return { kind: "mobility", job: "taxi", sector: paris === hauts ? undefined : paris ? "75" : "92" };
  }
  const match = /^(?:(continue|passerelle)-)?(taxi|vtc|vmdtr)$/.exec(category);
  if (!match) return;
  const job = match[2] as Job;
  if (match[1] === "continue") return { kind: "renew", job };
  return {
    kind: match[1] === "passerelle" ? "bridge" : "initial",
    job,
    format:
      row.web_mode === "distance" ? "distance" : Number.parseInt(row.start_time, 10) >= 17 ? "night" : "day",
  };
}

export function examFor(row: PublicSession) {
  const project = sessionProject(row);
  if (!project || !needsExam(project)) return;
  // La source publique ne fournit pas de convocation individuelle.
  // Montrer seulement le repère du mois si le cours finit avant l'écrit.
  const end = row.end_date || row.start_date;
  return exams.find((e) => e.written.slice(0, 7) === end.slice(0, 7) && e.written > end);
}

export const deadline = (row: PublicSession) => examFor(row)?.cutoff;

export function compatible(row: PublicSession, project: Project) {
  const p = sessionProject(row);
  if (!p || p.kind !== project.kind || p.job !== project.job) return false;
  if (p.kind === "mobility" && project.sector && p.sector !== project.sector) return false;
  if (!needsExam(p)) return true;
  return project.format ? p.format === project.format : p.format !== "online";
}

function starts(row: PublicSession) {
  return row.start_date + " " + row.start_time?.slice(0, 5);
}

export function upcoming(row: PublicSession, now: Date) {
  // Le flux public ne renvoie que "upcoming". Rejeter aussi un statut
  // remplacé pendant l'édition ou dans une simulation.
  if ("status" in row && row.status !== "upcoming") return false;
  if (!row.start_time) return false;
  const local = parisTime(now);
  // Toute demande T3P ferme à minuit à Paris, avant le premier cours.
  return sessionProject(row) ? row.start_date > local.slice(0, 10) : starts(row) > local;
}

const renewalRates = { taxi: rates.continueTaxi, vtc: rates.continueVTC, vmdtr: rates.continueVMDTR };

// Les formations continues et les mobilités se font en salle, au tarif du
// catalogue. Une offre différente doit être vérifiée par l’école, y compris
// si elle est arrivée entre le choix de la date et l’envoi du formulaire.
export function confirmedTerms(row: PublicSession) {
  const project = sessionProject(row);
  if (!project || (project.kind !== "renew" && project.kind !== "mobility")) return true;
  if (row.web_mode != null && row.web_mode !== "sur_place") return false;
  const price = row.price_override ?? row.formations.price;
  const hours = project.kind === "renew" ? rates.dureeContinueHeures :
    project.sector === "75" ? rates.dureeMobilite75Heures : rates.dureeMobilite92Heures;
  if (row.web_duration_hours != null && row.web_duration_hours !== hours) return false;
  return project.kind === "renew"
    ? price === renewalRates[project.job]
    : !!project.sector && price === rates.mobiliteGeographique;
}

export function canRequest(row: PublicSession, registered: boolean, now = new Date()) {
  const cutoff = deadline(row);
  const project = sessionProject(row);
  if (!registered && project?.kind === "initial" && row.start_date === "2027-01-11" && row.start_time >= "17:00") return false;
  const { max_participants: capacity, current_participants: taken } = row;
  return (
    !!project &&
    upcoming(row, now) && confirmedTerms(row) &&
    Number.isInteger(capacity) &&
    Number.isInteger(taken) &&
    taken >= 0 &&
    capacity > taken &&
    (registered || !cutoff || parisTime(now) < cutoff + " 12:00")
  );
}

export function chronological(a: PublicSession, b: PublicSession) {
  return starts(a).localeCompare(starts(b)) || a.id.localeCompare(b.id);
}

export function recommend(rows: PublicSession[], project: Project, selectedId?: string, now = new Date()) {
  // Une session à distance avec dates existe au planning, séparément des
  // formules en salle et de l'accès autonome à Campus.
  const available = rows.filter((row) =>
    compatible(row, project) &&
    (!needsExam(project) || project.format === "distance" || row.web_mode !== "distance") &&
    canRequest(row, false, now)
  );
  return available.find((row) => row.id === selectedId) ?? available.sort(chronological)[0];
}
