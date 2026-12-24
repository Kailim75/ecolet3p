import { validRenewalDate } from "@/components/formations/renewalDates";
import { orderSessions, catalogueOffer } from "@/components/formations/catalogueOffer";
import { spotsLeft, type PublicSession } from "@/lib/publicSessions";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import { renewalInfo } from "@/data/renewals";
import type { Job } from "@/components/preview52/types";

export function period(row: PublicSession) {
  const text = formatSessionPeriod(row.start_date, row.end_date);
  const twoDays = row.end_date && Date.parse(row.end_date) - Date.parse(row.start_date) === 86400000;
  return twoDays ? text.replace(/^du /, "").replace(" au ", " et ") : text.replace(/^du /, "Du ");
}

export function renewalSchedule(job: Job, rows: PublicSession[], status: string) {
  const { category, price } = renewalInfo(job);
  const offer = catalogueOffer({ category });
  const intended = orderSessions(rows, new Date(), offer);
  const sessions = intended.filter(row => validRenewalDate(row, category));
  const next = sessions.find(row => spotsLeft(row) > 0);
  const unavailable = status === "error" || intended.some(r =>
    r.web_mode === "distance" || (r.price_override ?? r.formations.price) !== price);
  const action = next ? "Demander une place" : unavailable ? "Vérifier les dates" : "Recevoir les prochaines dates";
  return { sessions, next, unavailable, action };
}
