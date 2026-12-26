import rates from "../data/tarifs.json";

// Le catalogue associe chaque référence à son tarif en centimes et à son libellé.
// src/test/almaPayment.test.ts vérifie la correspondance avec toutes les cartes du site.
type Offer = Readonly<{ id: string; title: string; amountCents: number }>;

function formats(id: string, title: string, amountCents: number): Offer[] {
  return [
    { id: id + "-journee", title: title + " (Journée)", amountCents },
    { id: id + "-soiree", title: title + " (Soirée)", amountCents },
  ];
}

// Les anciennes cartes initiales ne distinguent pas le jour du soir lors du paiement.
// Garder le libellé commun et ne jamais attribuer un horaire par défaut.
const initiales: readonly Offer[] = [
  { id: "initiale-taxi", title: "Formation Taxi", amountCents: 99000 },
  { id: "initiale-vtc", title: "Formation VTC", amountCents: 99000 },
  { id: "initiale-vmdtr", title: "Formation VMDTR", amountCents: 99000 },
];

export const almaOffers: readonly Offer[] = [
  ...initiales.flatMap(o => formats(o.id, o.title, o.amountCents)),
  // Premium est une formule distincte des packs du catalogue, pour les deux rythmes.
  ...formats("premium-taxi", "Formation Taxi Premium", 119000),
  ...formats("premium-vtc", "Formation VTC Premium", 119000),
  ...formats("premium-vmdtr", "Formation VMDTR Premium", 119000),
  { id: "continue-vtc", title: "Formation Continue VTC", amountCents: rates.continueVTC * 100 },
  { id: "continue-taxi", title: "Formation Continue Taxi", amountCents: rates.continueTaxi * 100 },
  { id: "continue-vmdtr", title: "Formation Continue VMDTR", amountCents: rates.continueVMDTR * 100 },
  { id: "passerelle-taxi", title: "Passerelle Taxi", amountCents: 66500 },
  { id: "passerelle-vtc", title: "Passerelle VTC", amountCents: 66500 },
  { id: "passerelle-vmdtr", title: "Passerelle VMDTR", amountCents: 66500 },
  { id: "renouvellement-carte-pro", title: "Renouvellement Carte Pro Taxi", amountCents: 25000 },
  { id: "mobilite-92", title: "Mobilité Géographique — Hauts-de-Seine (92)", amountCents: 44000 },
  { id: "mobilite-75", title: "Mobilité Géographique — Paris (75)", amountCents: 44000 },
  { id: "formation-pmr", title: "Formation Accessibilité / Transport PMR", amountCents: 29000 },
  { id: "formation-gestion", title: "Formation Gestion & Création d'Entreprise", amountCents: 39000 },
  { id: "formation-anglais", title: "Renforcement en Anglais Professionnel", amountCents: 35000 },
  { id: "formation-admin", title: "Accompagnement Administratif", amountCents: 19000 },
  ...formats("pack-double-activite", "Pack Double Activité", 149000),
  ...formats("pack-reconversion", "Pack Reconversion Complète", 109000),
  ...formats("pack-entrepreneur", "Pack Entrepreneur", 119000),
  ...formats("pack-serenite", "Pack Sérénité Administrative", 109000),
  ...formats("pack-international", "Pack International", 119000),
  ...formats("pack-accessibilite", "Pack Accessibilité", 115000),
];

const legacyOffers = [...initiales, ...almaOffers.filter(o => !o.id.startsWith("initiale-") && !o.id.startsWith("premium-"))];
const allowedFields = new Set([
  "offer_id", "amount", "formation_title", "installments_count",
  "customer_first_name", "customer_last_name", "customer_email", "customer_phone",
]);

interface AlmaRequest {
  offer: Offer;
  // Champs du précédent point d'entrée pendant le déploiement progressif.
  amountCents: number;
  formationTitle: string;
  returnUrl: string;
  cancelUrl: string;
  installments: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
}

export type AlmaValidation =
  | { ok: true; value: AlmaRequest }
  | { ok: false; error: string };

// Les deux arguments historiques sont ignorés. Une liste de prix sans référence
// produit ne peut jamais autoriser un paiement, même si les prix proviennent de la base.
export function validateAlmaRequest(
  body: unknown,
  _extraPrices?: readonly number[],
  _allowedOrigins?: readonly string[],
): AlmaValidation {
  if (!body || typeof body !== "object" || Array.isArray(body)
    || Object.keys(body).some(k => !allowedFields.has(k))) {
    return { ok: false, error: "invalid_body" };
  }
  const b = body as Record<string, unknown>;
  const byId = "offer_id" in b;
  if (byId && ("amount" in b || "formation_title" in b)) {
    return { ok: false, error: "ambiguous_offer" };
  }

  // Les deux contrats identifient l'offre avant tout contrôle de montant.
  const matches = byId
    ? almaOffers.filter(o => o.id === b.offer_id)
    : legacyOffers.filter(o => o.title === b.formation_title);
  if (matches.length !== 1) return { ok: false, error: "invalid_offer" };
  const offer = matches[0];
  if (!Number.isSafeInteger(offer.amountCents) || offer.amountCents <= 0) {
    return { ok: false, error: "invalid_price" };
  }
  // Ancien bouton : le montant sert uniquement à détecter une divergence, sans arrondi.
  if (!byId && b.amount !== offer.amountCents / 100) {
    return { ok: false, error: "amount_mismatch" };
  }

  const { installments_count, customer_first_name, customer_last_name, customer_email, customer_phone = "" } = b;
  if (typeof installments_count !== "number" || ![1, 2, 3, 4].includes(installments_count)) {
    return { ok: false, error: "invalid_installments" };
  }
  if (typeof customer_first_name !== "string" || !customer_first_name.trim() || customer_first_name.length > 100
    || typeof customer_last_name !== "string" || !customer_last_name.trim() || customer_last_name.length > 100
    || typeof customer_email !== "string" || customer_email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customer_email.trim())
    || typeof customer_phone !== "string" || customer_phone.length > 32) {
    return { ok: false, error: "invalid_customer" };
  }
  const phone = customer_phone.replace(/[\s().-]/g, "");
  if (phone && !/^\+?\d{9,15}$/.test(phone)) return { ok: false, error: "invalid_phone" };

  return {
    ok: true,
    value: {
      offer,
      amountCents: offer.amountCents,
      formationTitle: offer.title,
      returnUrl: "https://ecolet3p.fr/paiement?payment=return",
      cancelUrl: "https://ecolet3p.fr/paiement?payment=cancelled",
      installments: installments_count,
      firstName: customer_first_name.trim(),
      lastName: customer_last_name.trim(),
      email: customer_email.trim(),
      phone,
    },
  };
}

// Aucune redirection hors des domaines du prestataire ou vers une URL avec identifiants.
export function isAlmaCheckoutURL(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.port && !url.username && !url.password
      && (url.hostname.endsWith(".getalma.eu") || url.hostname.endsWith(".almapay.com"));
  } catch {
    return false;
  }
}

// Le formulaire par code est réservé au site public. Le prestataire ne doit
// ouvrir qu'une nouvelle demande en attente sur le domaine de règlement.
export function pendingCheckoutURL(value: unknown): string | null {
  if (!value || typeof value !== "object") return null;
  const payment = value as Record<string, unknown>;
  if (!isAlmaCheckoutURL(payment.payment_url) || new URL(payment.payment_url).origin !== "https://pay.getalma.eu" ||
      typeof payment.payment_id !== "string" || !payment.payment_id.trim() ||
      payment.processing_status !== "awaiting_authorization" ||
      !["not_ready", "not_started", "scored_yes", "scored_maybe"].some(state => state === payment.state) ||
      payment.installments_count !== 4 ||
      !almaOffers.some(o => o.id === payment.offer_id && o.amountCents === payment.purchase_amount)) return null;
  return payment.payment_url;
}
