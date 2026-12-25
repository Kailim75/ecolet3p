import { confirmedTerms, sessionProject, upcoming } from "../preview52/schedule";
import type { PublicSession } from "../../lib/publicSessions";

// Fermeture à minuit à Paris, y compris si le formulaire est resté ouvert.
export function validRenewalDate(row: PublicSession, category: string, now = new Date()) {
  return row.formations.category === category && sessionProject(row)?.kind === "renew"
    && upcoming(row, now) && confirmedTerms(row);
}
