import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { validateAlmaRequest } from "./validate.ts";

const ALLOWED_ORIGINS = [
  "https://ecolet3p.fr",
  "https://www.ecolet3p.fr",
  "https://ecolet3p.lovable.app",
  "https://id-preview--4d214708-ccf7-4a10-9cb5-0493cee9937c.lovable.app",
  "http://localhost:8080",
  "http://localhost:5173",
];

const buildCorsHeaders = (origin: string | null) => {
  const allowed = origin && ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];
  return {
    "Access-Control-Allow-Origin": allowed,
    "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type, x-supabase-client-platform, x-supabase-client-platform-version, x-supabase-client-runtime, x-supabase-client-runtime-version",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Vary": "Origin",
  };
};

// Use production API by default; switch to sandbox if the key starts with sk_test_
function getAlmaBaseUrl(apiKey: string): string {
  return apiKey.startsWith('sk_test_')
    ? 'https://api.sandbox.getalma.eu'
    : 'https://api.getalma.eu';
}

serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req.headers.get("origin"));

  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
  if (req.method !== "POST") return reply(405, { error: "method_not_allowed" });

  try {
    const checked = validateAlmaRequest(await req.json().catch(() => null));
    if (checked.ok === false) return reply(400, { error: checked.error });
    const v = checked.value;
    const ALMA_API_KEY = Deno.env.get("ALMA_API_KEY");
    if (!ALMA_API_KEY) return reply(503, { error: "payment_unavailable" });

    const baseUrl = getAlmaBaseUrl(ALMA_API_KEY);

    const almaPayload = {
      payment: {
        purchase_amount: v.offer.amountCents,
        installments_count: v.installments,
        return_url: "https://ecolet3p.fr/formations?payment=success",
        customer_cancel_url: "https://ecolet3p.fr/formations?payment=cancelled",
        locale: 'fr',
        custom_data: {
          offer_id: v.offer.id,
          formation_title: v.offer.title,
        },
      },
      customer: {
        first_name: v.firstName,
        last_name: v.lastName,
        email: v.email,
        ...(v.phone ? { phone: v.phone } : {}),
      },
    };

    const almaResponse = await fetch(`${baseUrl}/v1/payments`, {
      method: 'POST',
      redirect: 'error',
      headers: {
        'Authorization': `Alma-Auth ${ALMA_API_KEY}`,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(almaPayload),
    });

    const payment = almaResponse.ok ? await almaResponse.json() : null;
    if (typeof payment?.id !== "string" || !payment.id || typeof payment.url !== "string"
      || !payment.url.startsWith("https://") || typeof payment.state !== "string") {
      return reply(502, { error: "payment_not_confirmed" });
    }
    return reply(200, {
      payment_id: payment.id,
      payment_url: payment.url,
      state: payment.state,
      purchase_amount: v.offer.amountCents,
    });
  } catch {
    // Ne jamais inclure les coordonnées ou le détail des erreurs du prestataire.
    return reply(503, { error: "payment_not_confirmed" });
  }
});
