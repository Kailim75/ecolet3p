import { almaOffers } from "../_shared/almaCatalogue.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const ALLOWED_ORIGINS = [
  "https://ecolet3p.fr",
  "https://www.ecolet3p.fr",
  "https://ecolet3p.lovable.app",
  "https://preview--ecolet3p.lovable.app",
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

const allowedFields = new Set([
  "offer_id", "installments_count", "customer_first_name", "customer_last_name", "customer_email", "customer_phone",
]);
const isName = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 100 && /^[\p{L}\p{M} ’'.-]+$/u.test(value) && /\p{L}/u.test(value);

Deno.serve(async (req) => {
  const corsHeaders = buildCorsHeaders(req.headers.get("origin"));
  if (req.method === "OPTIONS") return new Response(null, { headers: corsHeaders });

  const reply = (status: number, body: Record<string, unknown>) => new Response(JSON.stringify(body), {
    status, headers: { ...corsHeaders, "Content-Type": "application/json", "Cache-Control": "no-store" },
  });
  if (req.method !== "POST") return reply(405, { error: "Méthode non autorisée." });
  const origin = req.headers.get("origin");
  if (!origin || !ALLOWED_ORIGINS.includes(origin)) return reply(403, { error: "Origine non autorisée." });

  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)
      || Object.keys(body).some(key => !allowedFields.has(key))) {
      return reply(400, { error: "Paramètres de paiement invalides." });
    }
    const { offer_id, installments_count, customer_first_name, customer_last_name,
      customer_email, customer_phone = "" } = body;
    if (typeof offer_id !== "string" || ![2, 3, 4].includes(installments_count)
      || !isName(customer_first_name) || !isName(customer_last_name)
      || typeof customer_email !== "string" || customer_email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer_email)
      || typeof customer_phone !== "string" || customer_phone.length > 32) {
      return reply(400, { error: "Paiement ou coordonnées invalides." });
    }
    const phone = customer_phone.replace(/[ ().-]/g, "");
    if (customer_phone && !/^\+?\d{9,15}$/.test(phone)) {
      return reply(400, { error: "Téléphone invalide." });
    }

    // Point d'entrée du catalogue public. Le navigateur choisit uniquement une référence.
    // Les tarifs, les désignations et les URL sont déterminés par le serveur.
    const offer = almaOffers.find(({ id }) => id === offer_id);
    if (!offer || !Number.isSafeInteger(offer.amountCents) || offer.amountCents < 15000) {
      return reply(400, { error: "Offre indisponible." });
    }
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const ip = req.headers.get("cf-connecting-ip") || req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "unknown";
    const source = new TextEncoder().encode("alma:" + ip);
    const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", source));
    const { data: allowed, error } = await supabaseAdmin.rpc("allow_alma_checkout", {
      p_source_hash: Array.from(hash, b => b.toString(16).padStart(2, "0")).join(""),
    });
    if (error) return reply(503, { error: "Paiement indisponible." });
    if (allowed !== true) return reply(429, { error: "Veuillez patienter avant de réessayer." });

    const apiKey = Deno.env.get("ALMA_API_KEY");
    if (!apiKey) return reply(503, { error: "Paiement indisponible." });
    const response = await fetch(`${getAlmaBaseUrl(apiKey)}/v1/payments`, {
      method: "POST",
      redirect: "error",
      headers: { Authorization: `Alma-Auth ${apiKey}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        payment: {
          purchase_amount: offer.amountCents,
          installments_count,
          return_url: "https://ecolet3p.fr/formations?payment=success",
          customer_cancel_url: "https://ecolet3p.fr/formations?payment=cancelled",
          locale: "fr",
          custom_data: { offer_id: offer.id, formation_title: offer.title },
        },
        customer: {
          first_name: customer_first_name.trim(),
          last_name: customer_last_name.trim(),
          email: customer_email,
          ...(phone ? { phone } : {}),
        },
      }),
    });

    // Aucun détail client ou contenu des erreurs du prestataire dans les réponses et journaux.
    const payment = response.ok ? await response.json() : null;
    if (typeof payment?.id !== "string" || !payment.id || typeof payment.url !== "string"
      || !payment.url.startsWith("https://") || typeof payment.state !== "string") {
      return reply(502, { error: "Création du paiement non confirmée." });
    }
    return reply(200, { payment_id: payment.id, payment_url: payment.url, state: payment.state, purchase_amount: offer.amountCents });
  } catch {
    return reply(503, { error: "Création du paiement non confirmée." });
  }
});
