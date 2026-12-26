import { isAlmaCheckoutURL, validateAlmaRequest } from "./validate.ts";

const siteOrigins = ["https://ecolet3p.fr", "https://www.ecolet3p.fr"];
const testOrigins = [
  "https://preview--ecolet3p.lovable.app",
  "https://id-preview--4d214708-ccf7-4a10-9cb5-0493cee9937c.lovable.app",
  "http://localhost:8080",
  "http://localhost:5173",
];

type Approval = { amount_cents: number; order: unknown; approved_plan: unknown; facture_id?: string | null };
type Claim = (code: string) => Promise<Approval | null>;
type RecordPending = (code: string, paymentId: string, factureId: string | null) => Promise<boolean>;
type Instalment = { purchase_amount: number; due_date: string };
const invoiceIdPattern = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/;

interface CheckoutConfig {
  key?: string;
  mode?: string;
  send: typeof fetch;
  claim?: Claim;
  recordPending?: RecordPending;
}

// Une clé de production ne suffit jamais à elle seule à activer le mode réel.
function environment({ key, mode }: CheckoutConfig) {
  if (!key || /\s/.test(key)) return null;
  if (mode === "live" && /^sk_live_.+/.test(key)) return "live";
  if ((!mode || mode === "sandbox") && /^sk_test_.+/.test(key)) return "sandbox";
  return null;
}

function validPlan(plan: unknown, total: number): plan is Instalment[] {
  if (!Array.isArray(plan) || plan.length !== 4) return false;
  let previous = "";
  let sum = 0;
  for (const item of plan) {
    if (!item || !Number.isSafeInteger(item.purchase_amount) || item.purchase_amount <= 0 ||
        typeof item.due_date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(item.due_date) ||
        item.due_date <= previous) return false;
    const date = new Date(item.due_date + "T00:00:00Z");
    if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== item.due_date) return false;
    sum += item.purchase_amount;
    previous = item.due_date;
  }
  return sum === total && plan[0].purchase_amount * 10 <= total * 3;
}

const parisDate = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Paris", year: "numeric", month: "2-digit", day: "2-digit",
});

// Les dates Alma sont des timestamps Unix en secondes. Le contrat porte sur
// les jours civils français et peut prévoir des intervalles irréguliers.
function matchesPlan(plan: unknown, approved: Instalment[]) {
  if (!Array.isArray(plan) || plan.length !== approved.length) return false;
  return approved.every(({ purchase_amount, due_date }, index) => {
    const item = plan[index];
    return item?.state === "pending" && item.is_check === false &&
      item.customer_fee === 0 && item.customer_interest === 0 &&
      item.purchase_amount === purchase_amount &&
      (item.original_purchase_amount == null || item.original_purchase_amount === purchase_amount) &&
      (item.total_amount == null || item.total_amount === purchase_amount) &&
      Number.isSafeInteger(item.due_date) && item.due_date > 0 && item.due_date < 253402300800 &&
      parisDate.format(new Date(item.due_date * 1000)) === due_date;
  });
}

// Point d’entrée public. La clé de test n’autorise que le catalogue fictif.
export function handleCheckout(req: Request, config: CheckoutConfig) {
  return checkout(req, config);
}

// Le banc local injecte sa propre source fictive. Ce point d’entrée n’est
// relié à aucune route HTTP déployée et ne reçoit jamais le client du centre.
export function handleSandboxFixture(req: Request, config: {
  key: string; send: typeof fetch; claimFixture: Claim; recordFixture: RecordPending;
}) {
  return checkout(req, {
    key: config.key, mode: "sandbox", send: config.send, recordPending: config.recordFixture,
  }, config.claimFixture);
}

async function checkout(req: Request, config: CheckoutConfig, fixture?: Claim): Promise<Response> {
  const mode = environment(config);
  const origin = req.headers.get("origin");
  const permitted = origin && (fixture
    ? mode === "sandbox" && (origin === "http://localhost:5173" || origin === "http://localhost:8080")
    : siteOrigins.includes(origin) || (mode === "sandbox" && testOrigins.includes(origin)));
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
    const input = await req.json().catch(() => null);
    const code = input?.authorization_code;
    const authorized = typeof code === "string" && /^[a-f0-9]{64}$/.test(code) && Object.keys(input).length === 1;
    const requiresCode = mode === "live" || !!fixture;
    const claim = fixture ?? config.claim;
    if (requiresCode && (!authorized || !claim)) return reply(403, { error: "approval_required" });
    if (requiresCode && !config.recordPending) return reply(503, { error: "payment_unavailable" });
    if (!requiresCode && code !== undefined) return reply(403, { error: "sandbox_only" });
    const approval = requiresCode ? await claim!(code) : null;
    if (requiresCode && !approval) return reply(403, { error: "approval_required" });
    const checked = validateAlmaRequest(approval ? approval.order : input);
    if (checked.ok === false) return reply(400, { error: checked.error });
    const v = checked.value;
    let approved: Instalment[] | undefined;
    const factureId = approval?.facture_id ?? null;
    if (approval) {
      if (approval.amount_cents !== v.offer.amountCents || !v.phone || v.installments !== 4 ||
          (factureId !== null && (typeof factureId !== "string" || !invoiceIdPattern.test(factureId) ||
            factureId === "00000000-0000-0000-0000-000000000000")) ||
          !validPlan(approval.approved_plan, v.offer.amountCents)) {
        return reply(403, { error: "approval_mismatch" });
      }
      approved = approval.approved_plan;
    }
    const payOrigin = mode === "sandbox" ? "https://pay.sandbox.getalma.eu" : "https://pay.getalma.eu";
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
        custom_data: {
          offer_id: v.offer.id, formation_title: v.offer.title,
          ...(factureId ? { facture_id: factureId } : {}),
        },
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
    // Quand les deux statuts sont fournis, ils doivent tous deux permettre l'ouverture.
    const pendingState = ["not_ready", "not_started", "scored_yes", "scored_maybe"].includes(payment?.state);
    const pending = payment?.processing_status == null
      ? pendingState
      : payment.processing_status === "awaiting_authorization" && (payment.state == null || pendingState);
    if (!pending || payment.expired_at || payment.cancelation_reason ||
        typeof payment.id !== "string" || !/^\S{1,255}$/.test(payment.id) || !isAlmaCheckoutURL(payment.url) ||
        new URL(payment.url).origin !== payOrigin ||
        payment.purchase_amount !== v.offer.amountCents || payment.installments_count !== v.installments ||
        (payment.total_amount != null && payment.total_amount !== v.offer.amountCents) ||
        (approved && !matchesPlan(payment.payment_plan, approved)) ||
        (payment.custom_data?.facture_id ?? null) !== factureId ||
        (factureId && (payment.id.includes(factureId) || payment.url.includes(factureId))) ||
        (payment.custom_data?.offer_id != null && payment.custom_data.offer_id !== v.offer.id)) {
      return reply(502, { error: "payment_not_confirmed" });
    }
    // Aucun lien transmis sans trace serveur, même pour un rapprochement manuel.
    if (requiresCode && await config.recordPending!(code, payment.id, factureId) !== true) {
      return reply(503, { error: "payment_not_confirmed" });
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
