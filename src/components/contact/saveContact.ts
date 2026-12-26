import { supabase } from "@/integrations/supabase/client";
import { trackLeadConversion } from "@/lib/trackConversion";
import { analytics } from "@/lib/analytics";
import { isSitePreview } from "@/lib/sitePreview";

export type ContactRecord = {
  full_name: string;
  email: string;
  phone: string;
  formation: string | null;
  message: string | null;
  status: "new";
};

export async function saveContact(id: string, record: ContactRecord, firstName: string, lastName: string) {
  if (isSitePreview()) throw new Error("Envoi désactivé dans l’aperçu");
  const { error } = await supabase.from("contact_requests").insert({ id, ...record });
  if (error) return error.code === "23505" ? "duplicate" : "failed";

  // Le CRM est alimenté par l’outbox de la base. Les effets facultatifs ne
  // doivent jamais proposer de renvoyer une demande déjà enregistrée.
  const { email, phone } = record;
  try { trackLeadConversion(id, { firstName, lastName, email, phone }); } catch { /* Mesure facultative. */ }
  try { analytics.trackFormSubmission("contact"); } catch { /* Mesure facultative. */ }
  try {
    void Promise.resolve(supabase.functions.invoke("notify-contact-request", { body: { record } })).catch(() => undefined);
  } catch { /* Notification facultative. */ }
  return "saved";
}
