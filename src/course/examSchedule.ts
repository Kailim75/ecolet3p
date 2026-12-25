import { available, offerForJob, orderSessions, requiresCma } from "@/components/formations/catalogueOffer";
import { deadline, sessionProject } from "@/components/preview52/schedule";
import type { Job, Project } from "@/components/preview52/types";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import { publicPrice, type PublicSession } from "@/lib/publicSessions";

// Une fiche en accès direct et la navigation React doivent proposer les mêmes
// dates et la même action, en particulier après la clôture du dossier CMA.
export function examSchedule(kind: "bridge" | "initial", job: Job, rows: PublicSession[], error: boolean, format?: Project["format"]) {
  const offer = offerForJob(kind, job);
  if (offer.project && format && kind === "initial") offer.project.format = format;
  const sessions = orderSessions(rows, new Date(), offer);
  const next = sessions.find(row => available(row) && !requiresCma(row));
  const reserved = !next && sessions.find(row => requiresCma(row));
  const action = next ? "Demander une place" : error ? "Réessayer" : "Recevoir les prochaines dates";
  return { sessions, next, reserved, unavailable: error, action };
}

export function examDate(row: PublicSession) {
  const format = sessionProject(row)?.format;
  const rhythm = format === "night" ? "Soirée" : format === "distance" ? "À distance" : "Journée";
  const cutoff = deadline(row);
  return {
    label: rhythm + " · " + publicPrice(row),
    date: formatSessionPeriod(row.start_date, row.end_date).replace(/^du /, "Du "),
    cutoff: cutoff ? "Clôture CMA le " + formatSessionPeriod(cutoff) + " à midi." : undefined,
    registered: requiresCma(row),
    rate: row.price_override ?? row.formations.price,
  };
}
