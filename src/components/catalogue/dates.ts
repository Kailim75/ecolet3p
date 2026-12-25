import { catalogueOffer, orderSessions } from "@/components/formations/catalogueOffer";
import { urlChoice } from "@/components/formations/courseLinks";
import { validRenewalDate } from "@/components/formations/renewalDates";
import { compatible, parisTime, sessionProject } from "@/components/preview52/schedule";
import { validMobilityDate } from "@/course/mobilitySchedule";
import type { PublicSession } from "@/lib/publicSessions";

/** Une campagne ne suffit pas à choisir une formation pour le visiteur. */
export function selectedOfferId(search: string): string {
  const query = new URLSearchParams(search);
  if (["metier", "objectif", "rythme", "departement"].some(key => query.getAll(key).length > 1)) return "";
  const { job, kind } = urlChoice(search);
  if (!job || !kind) return "";
  const rhythm = query.get("rythme");
  if (kind === "initial") {
    if (rhythm === "journee") return "initiale-" + job + "-journee";
    if (rhythm === "soiree" || rhythm === "soir") return "initiale-" + job + "-soiree";
    return "";
  }
  // L'accès autonome à Campus n'est pas un cours daté.
  if (rhythm === "en-ligne" || rhythm === "distance") return "";
  if (kind === "bridge") return "passerelle-" + job;
  if (kind === "renew") return "continue-" + job;
  const sector = query.get("departement");
  if (kind === "mobility" && job === "taxi" && (sector === "75" || sector === "92")) return "mobilite-" + sector;
  return "";
}

export function catalogueDates(rows: PublicSession[], offerId: string, now = new Date()): {
  rows: PublicSession[];
  uncertain: boolean;
} {
  const offer = offerId ? catalogueOffer({ offerId }) : undefined;
  // Les fiches historiques acceptent aussi des catégories génériques. Ici une
  // initiale doit désigner son rythme exact et une prestation sans calendrier
  // (ex. aide administrative) ne doit jamais afficher les dates d'une autre offre.
  const incomplete = offer?.project?.kind === "initial" && (!offerId.startsWith("initiale-") || !offer.project.format);
  if ((offer && !offer.category) || incomplete) return { rows: [], uncertain: false };
  const today = parisTime(now).slice(0, 10);
  let uncertain = false;
  // orderSessions applique la limite CMA à midi et classe les dates ouvertes
  // avant celles réservées aux inscrits à l'écrit, puis les stages complets.
  const dates = orderSessions(rows, now).filter(row => {
    const category = row.formations.category;
    if (category === "continue" || category === "mobilite") {
      // Anciens créneaux sans métier ou zone exploitable.
      if (row.start_date <= today) return false;
      if (!offer || offer.project?.kind === (category === "continue" ? "renew" : "mobility")) uncertain = true;
      return false;
    }
    if (offer && category !== offer.category) return false;
    const project = sessionProject(row);
    if (project?.kind === "renew") {
      if (row.start_date <= today) return false;
      if (!validRenewalDate(row, category, now)) {
        uncertain = true;
        return false;
      }
    }
    if (project?.kind === "mobility") {
      // Contrôler l'ambiguïté avant le filtre de zone. Montrouge est le lieu
      // des cours, pas nécessairement le département demandé.
      if (project.sector && offer?.project?.sector && project.sector !== offer.project.sector) return false;
      if (!project.sector || !validMobilityDate(row, project.sector, now)) {
        uncertain = true;
        return false;
      }
    }
    return !offer?.project || compatible(row, offer.project);
  });
  return { rows: dates, uncertain };
}
