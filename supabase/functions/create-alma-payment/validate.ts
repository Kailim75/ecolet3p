// Validation du paiement Alma : le montant n'est jamais repris tel quel du navigateur,
// il doit correspondre à un tarif publié de l'école.

/** Tarifs publiés (src/data/tarifs.json et packs de src/data/offreCatalogueData.ts), en euros.
 *  src/test/almaPayment.test.ts vérifie que cette liste couvre tout le catalogue. */
export const PUBLISHED_PRICES: readonly number[] = [
  170, 190, 250, 290, 350, 390, 440, 665, 990, 1090, 1150, 1190, 1490,
];

export const ALLOWED_INSTALLMENTS: readonly number[] = [1, 2, 3, 4];
const DEFAULT_RETURN_URL = "https://ecolet3p.fr/formations?payment=success";
const DEFAULT_CANCEL_URL = "https://ecolet3p.fr/formations?payment=cancelled";

export interface AlmaRequest {
  amountCents: number;
  installments: number;
  formationTitle: string;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  returnUrl: string;
  cancelUrl: string;
}

export type AlmaValidation =
  | { ok: true; value: AlmaRequest }
  | { ok: false; error: string };

const text = (v: unknown, max: number) =>
  String(v ?? "").replace(/[\u0000-\u001f\u007f]/g, " ").trim().slice(0, max);

const siteUrl = (v: unknown, fallback: string, origins: readonly string[]) => {
  if (typeof v !== "string" || v.length > 500) return fallback;
  try {
    const u = new URL(v);
    return origins.includes(u.origin) ? u.toString() : fallback;
  } catch {
    return fallback;
  }
};

/**
 * @param body corps de la requête
 * @param extraPrices tarifs actifs lus en base (formations), en euros
 * @param allowedOrigins origines du site autorisées pour les adresses de retour
 */
export function validateAlmaRequest(
  body: unknown,
  extraPrices: readonly number[] = [],
  allowedOrigins: readonly string[] = [],
): AlmaValidation {
  if (!body || typeof body !== "object") return { ok: false, error: "invalid_body" };
  const b = body as Record<string, unknown>;

  if (typeof b.amount !== "number" || !Number.isFinite(b.amount)) return { ok: false, error: "invalid_amount" };
  const amountCents = Math.round(b.amount * 100);
  const allowedCents = new Set(
    [...PUBLISHED_PRICES, ...extraPrices]
      .filter((p) => Number.isFinite(p) && p > 0)
      .map((p) => Math.round(p * 100)),
  );
  if (!allowedCents.has(amountCents)) return { ok: false, error: "amount_not_published" };

  if (typeof b.installments_count !== "number" || !ALLOWED_INSTALLMENTS.includes(b.installments_count)) {
    return { ok: false, error: "invalid_installments" };
  }

  const email = text(b.customer_email, 254);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) return { ok: false, error: "invalid_email" };

  return {
    ok: true,
    value: {
      amountCents,
      installments: b.installments_count,
      formationTitle: text(b.formation_title, 120),
      firstName: text(b.customer_first_name, 80),
      lastName: text(b.customer_last_name, 80),
      email,
      phone: text(b.customer_phone, 30),
      returnUrl: siteUrl(b.return_url, DEFAULT_RETURN_URL, allowedOrigins),
      cancelUrl: siteUrl(b.cancel_url, DEFAULT_CANCEL_URL, allowedOrigins),
    },
  };
}
