import { isSitePreview } from "./sitePreview";
import { readCookieConsent } from "@/lib/cookieConsent";
import { isTestLead } from "../../supabase/functions/_shared/crmLeads";

type LeadContact = { firstName: string; lastName: string; email: string; phone: string };
const reported = new Set<string>();
const leadUuid = /^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i;

// Les marqueurs du CRM et les coordonnées réservées aux essais sont lus localement.
// Ni la formation ni le message libre ne servent à détecter un essai.
function isTechnicalTest({ firstName, lastName, email, phone }: LeadContact) {
  const name = [firstName, lastName].join(" ").replace(/[-–—_.]+/g, " ");
  const number = phone.replace(/[\s.()-]/g, "").replace(/^(?:\+|00)330?/, "0");
  return isTestLead(name, email)
    || /(?:^|\s)(?:essai|test)(?:\s|$)/i.test(name)
    || /@(?:[\w-]+\.)*example\.(?:com|org|net)$/i.test(email.trim())
    || /^06399800\d{2}$/.test(number);
}

/** Une conversion au plus par demande enregistrée, sans donnée de contact dans la balise. */
export function trackLeadConversion(id: string, contact: LeadContact) {
  if (typeof window === "undefined" || isSitePreview()) return;
  if (!contact || !leadUuid.test(id)) return;
  if (isTechnicalTest(contact)) {
    console.info("[T3P Ads] Essai exclu avant envoi de la conversion.");
    return;
  }
  // gtag may remain present after withdrawal, or load for analytics alone.
  if (readCookieConsent()?.marketing !== true || typeof window.gtag !== "function") return;
  const transactionId = id.toLowerCase();
  if (reported.has(transactionId)) return;
  // Réserver avant l'appel pour empêcher aussi un déclenchement réentrant.
  reported.add(transactionId);

  window.gtag("event", "conversion", {
    send_to: "AW-18546542995/etILCIrlgq8dEJOT14tF",
    transaction_id: transactionId,
    value: 1.0,
    currency: "EUR",
  });
}
