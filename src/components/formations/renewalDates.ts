import { parisTime } from "../preview52/schedule";
import type { PublicSession } from "../../lib/publicSessions";
import rates from "../../data/tarifs.json";

// Fermeture à minuit à Paris, y compris si le formulaire est resté ouvert.
export function validVtcDate(row: PublicSession, now = new Date()) {
  return row.formations.category === "continue-vtc" &&
    row.start_date > parisTime(now).slice(0, 10) && row.web_mode !== "distance" &&
    (row.price_override ?? row.formations.price) === rates.continueVTC;
}
