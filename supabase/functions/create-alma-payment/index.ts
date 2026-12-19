import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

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

// Le navigateur identifie une session. Seul le catalogue détermine le montant et le libellé.
type Offer = {
  id: string;
  web_title: string | null;
  price_override: number | null;
  formations: { title: string; price: number | null };
};

function cents(price: number | null): number | null {
  if (typeof price !== "number" || !Number.isFinite(price) || price <= 0) return null;
  const value = Math.round(price * 100);
  return Number.isSafeInteger(value) && value / 100 === price ? value : null;
}

const allowedFields = new Set([
  "session_id", "installments_count", "customer_first_name", "customer_last_name", "customer_email", "customer_phone",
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
  const token = req.headers.get("Authorization")?.match(/^Bearer\s+([^\s,]+)$/i)?.[1];
  if (!token) return reply(401, { error: "Connexion requise." });

  try {
    const supabaseAdmin = createClient(
      Deno.env.get("SUPABASE_URL")!,
      Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
      { auth: { persistSession: false, autoRefreshToken: false } },
    );
    const { data: identity, error: authError } = await supabaseAdmin.auth.getUser(token);
    if (authError || !identity?.user?.id || identity.user.is_anonymous) {
      return reply(401, { error: "Connexion requise." });
    }
    const { data: admin, error: roleError } = await supabaseAdmin.from("user_roles")
      .select("user_id, role").eq("user_id", identity.user.id).eq("role", "admin").maybeSingle();
    if (roleError) return reply(503, { error: "Vérification des droits indisponible." });
    if (admin?.user_id !== identity.user.id || admin.role !== "admin") {
      return reply(403, { error: "Accès réservé aux administrateurs." });
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object" || Array.isArray(body)
      || Object.keys(body).some(key => !allowedFields.has(key))) {
      return reply(400, { error: "Paramètres de paiement invalides." });
    }
    const { session_id, installments_count = 4, customer_first_name, customer_last_name, customer_email, customer_phone } = body;
    if (!Number.isInteger(installments_count) || installments_count < 1 || installments_count > 4) {
      return reply(400, { error: "Choisissez un paiement en 1 à 4 fois." });
    }
    if (typeof session_id !== "string" || !/^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i.test(session_id)
      || !isName(customer_first_name) || !isName(customer_last_name)
      || typeof customer_email !== "string" || customer_email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer_email)
      || typeof customer_phone !== "string" || !/^\+?\d{9,15}$/.test(customer_phone)) {
      return reply(400, { error: "Session ou coordonnées invalides." });
    }

    const today = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Paris" }).format(new Date());
    const { data: session, error: sessionError } = await supabaseAdmin.from("formation_sessions")
      .select("id, web_title, price_override, formations!inner(title, price)")
      .eq("id", session_id)
      .eq("status", "upcoming")
      .eq("formations.is_active", true)
      .gte("start_date", today)
      .maybeSingle<Offer>();
    if (sessionError) return reply(503, { error: "Catalogue indisponible." });
    if (!session?.formations) return reply(409, { error: "Session indisponible." });
    const purchaseAmount = cents(session.price_override ?? session.formations.price);
    const title = session.web_title?.trim() || session.formations.title?.trim();
    if (!purchaseAmount || !title) return reply(409, { error: "Tarif ou formation à confirmer." });

    const apiKey = Deno.env.get("ALMA_API_KEY");
    if (!apiKey) return reply(503, { error: "Paiement indisponible." });
    const response = await fetch(`${getAlmaBaseUrl(apiKey)}/v1/payments`, {
      method: "POST",
      redirect: "error",
      headers: { Authorization: `Alma-Auth ${apiKey}`, "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({
        payment: {
          purchase_amount: purchaseAmount,
          installments_count,
          return_url: "https://ecolet3p.fr/formations?payment=success",
          customer_cancel_url: "https://ecolet3p.fr/formations?payment=cancelled",
          locale: "fr",
          custom_data: { session_id: session.id, formation_title: title },
        },
        customer: {
          first_name: customer_first_name.trim(),
          last_name: customer_last_name.trim(),
          email: customer_email,
          phone: customer_phone,
        },
      }),
    });

    // Aucun détail client ou contenu des erreurs du prestataire dans les réponses et journaux.
    const payment = response.ok ? await response.json() : null;
    if (typeof payment?.id !== "string" || !payment.id || typeof payment.url !== "string"
      || !payment.url.startsWith("https://") || typeof payment.state !== "string") {
      return reply(502, { error: "Création du paiement non confirmée." });
    }
    return reply(200, { payment_id: payment.id, payment_url: payment.url, state: payment.state });
  } catch {
    return reply(503, { error: "Création du paiement non confirmée." });
  }
});
