import { isAlmaCheckoutURL, validateAlmaRequest } from "./validate.ts";

const siteOrigins = ["https://ecolet3p.fr", "https://www.ecolet3p.fr"];
const testOrigins = [
  "https://preview--ecolet3p.lovable.app",
  "https://id-preview--4d214708-ccf7-4a10-9cb5-0493cee9937c.lovable.app",
  "http://localhost:8080",
  "http://localhost:5173",
];

interface CheckoutConfig {
  key?: string;
  mode?: string;
  send: typeof fetch;
}

// Un mode absent ou une clé inconnue ne doivent jamais activer le paiement réel par défaut.
function environment({ key, mode }: CheckoutConfig) {
  if (!key?.trim()) return null;
  const inferred = key.startsWith("sk_test_") ? "sandbox" : key.startsWith("sk_live_") ? "live" : null;
  if (mode && inferred && mode !== inferred) return null;
  if (mode && mode !== "live" && mode !== "sandbox") return null;
  return mode || inferred;
}

export async function handleCheckout(req: Request, config: CheckoutConfig): Promise<Response> {
  const mode = environment(config);
  const origin = req.headers.get("origin");
  const permitted = origin && (siteOrigins.includes(origin) ||
    (mode === "sandbox" && testOrigins.includes(origin)));
  const headers = {
    ...(permitted ? { "Access-Control-Allow-Origin": origin } : {}),
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Cache-Control": "no-store",
    "Vary": "Origin",
  };
  const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), {
    status, headers: { ...headers, "Content-Type": "application/json" },
  });
  if (!permitted) return reply(403, { error: "origin_not_allowed" });
  if (req.method === "OPTIONS") return new Response(null, { status: 204, headers });
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });
  if (!mode) return reply(503, { error: "payment_unavailable" });
  if (req.headers.get("content-type")?.split(";")[0].trim().toLowerCase() !== "application/json") {
    return reply(415, { error: "invalid_body" });
  }

  try {
    const checked = validateAlmaRequest(await req.json().catch(() => null));
    if (checked.ok === false) return reply(400, { error: checked.error });
    const v = checked.value;
    const baseUrl = mode === "sandbox" ? "https://api.sandbox.getalma.eu" : "https://api.getalma.eu";
    // Ne jamais renvoyer un essai d’intégration sur le domaine public.
    // Les URL proviennent uniquement des listes contrôlées ci-dessus.
    const returns = mode === "sandbox" ? testOrigins[0] : "https://ecolet3p.fr";
    const paymentRequest = {
      payment: {
        purchase_amount: v.offer.amountCents,
        installments_count: v.installments,
        return_url: returns + "/paiement?payment=return",
        customer_cancel_url: returns + "/paiement?payment=cancelled",
        failure_return_url: returns + "/paiement?payment=refused",
        locale: "fr",
        custom_data: { offer_id: v.offer.id, formation_title: v.offer.title },
      },
      customer: {
        first_name: v.firstName,
        last_name: v.lastName,
        email: v.email,
        ...(v.phone ? { phone: v.phone } : {}),
      },
    };
    const response = await config.send(baseUrl + "/v1/payments", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(15000),
      headers: {
        "Authorization": "Alma-Auth " + config.key,
        "Content-Type": "application/json",
        "Accept": "application/json",
      },
      body: JSON.stringify(paymentRequest),
    });

    // Une création doit ouvrir une demande en attente, jamais confirmer l'inscription.
    const payment = response.ok ? await response.json() : null;
    const pending = payment?.processing_status === "awaiting_authorization" ||
      (payment?.processing_status == null && ["not_ready", "not_started", "scored_yes", "scored_maybe"].includes(payment?.state));
    if (!pending || payment.state === "scored_no" || payment.expired_at || payment.cancelation_reason ||
        typeof payment.id !== "string" || !payment.id.trim() || !isAlmaCheckoutURL(payment.url) ||
        payment.purchase_amount !== v.offer.amountCents || payment.installments_count !== v.installments ||
        (payment.custom_data?.offer_id != null && payment.custom_data.offer_id !== v.offer.id)) {
      return reply(502, { error: "payment_not_confirmed" });
    }
    return reply(200, {
      payment_id: payment.id,
      payment_url: payment.url,
      state: payment.state ?? "not_started",
      processing_status: "awaiting_authorization",
      purchase_amount: payment.purchase_amount,
      installments_count: payment.installments_count,
      offer_id: v.offer.id,
    });
  } catch {
    // Aucune donnée personnelle ou erreur du prestataire dans la réponse.
    return reply(503, { error: "payment_not_confirmed" });
  }
}
