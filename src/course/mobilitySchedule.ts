import { catalogueOffer, orderSessions } from "@/components/formations/catalogueOffer";
import { sessionProject, upcoming } from "@/components/preview52/schedule";
import { spotsLeft, type PublicSession } from "@/lib/publicSessions";
import rates from "@/data/tarifs.json";

export type Sector = "75" | "92";
export const mobilityCategory = "mobilite-taxi";

export function mobilityInfo(sector: Sector) {
  return {
    path: `/formations/mobilite/${sector}` as const,
    category: mobilityCategory,
    offerId: `mobilite-${sector}`,
    title: "Mobilité Taxi " + sector,
    price: rates.mobiliteGeographique,
    hours: sector === "75" ? rates.dureeMobilite75Heures : rates.dureeMobilite92Heures,
  };
}

// Une même catégorie pour les deux zones. Le lieu des cours à Montrouge
// ne détermine jamais l'autorisation visée.
export function validMobilityDate(row: PublicSession, sector: Sector, now = new Date()) {
  const project = sessionProject(row);
  return project?.kind === "mobility" && project.sector === sector &&
    row.web_mode !== "distance" && upcoming(row, now) &&
    (row.price_override ?? row.formations.price) === rates.mobiliteGeographique;
}

export function mobilitySchedule(sector: Sector, rows: PublicSession[], status: string, now = new Date()) {
  const offer = catalogueOffer(mobilityInfo(sector));
  const intended = orderSessions(rows, now, offer);
  const sessions = intended.filter(row => validMobilityDate(row, sector, now));
  const next = sessions.find(row => spotsLeft(row) > 0);
  const unavailable = status === "error" || intended.length !== sessions.length;
  const action = next ? "Demander une place" : unavailable ? "Vérifier les dates" : "Recevoir les prochaines dates";
  return { sessions, next, unavailable, action };
}
