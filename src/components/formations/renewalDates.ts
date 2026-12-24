import { parisTime } from "../preview52/schedule";
import type { PublicSession } from "../../lib/publicSessions";
import { renewalJob, renewals } from "../../data/renewals";

// Fermeture à minuit à Paris, y compris si le formulaire est resté ouvert.
export function validRenewalDate(row: PublicSession, category: string, now = new Date()) {
  const job = renewalJob("/formations/" + category);
  return !!job && row.formations.category === category &&
    row.start_date > parisTime(now).slice(0, 10) && row.web_mode !== "distance" &&
    (row.price_override ?? row.formations.price) === renewals[job].price;
}
