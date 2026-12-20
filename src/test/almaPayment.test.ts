import { describe, it, expect } from "vitest";
import tarifs from "@/data/tarifs.json";
import {
  formationsInitiales, formationsContinues, formationsPasserelles, formationsMobilite,
  formationRecupPoints, formationsComplementaires, packs,
} from "@/data/offreCatalogueData";
import { validateAlmaRequest, PUBLISHED_PRICES } from "../../supabase/functions/create-alma-payment/validate";

const ORIGINS = ["https://ecolet3p.fr"];
const base = {
  amount: 990,
  installments_count: 4,
  formation_title: "Formation VTC",
  customer_first_name: "Test",
  customer_last_name: "Test",
  customer_email: "test@example.com",
  customer_phone: "",
};

describe("paiement Alma : montant imposé par les tarifs publiés", () => {
  it("accepte un tarif publié et le convertit en centimes", () => {
    const r = validateAlmaRequest(base, [], ORIGINS);
    expect(r.ok && r.value.amountCents).toBe(99000);
  });

  it("refuse un montant choisi librement", () => {
    for (const amount of [1, 0.01, 989, 100, -990, 99000, Number.NaN]) {
      expect(validateAlmaRequest({ ...base, amount }, [], ORIGINS)).toEqual({ ok: false, error: expect.stringMatching(/amount/) });
    }
    expect(validateAlmaRequest({ ...base, amount: "990" }, [], ORIGINS).ok).toBe(false);
  });

  it("accepte un tarif actif lu en base en plus du catalogue", () => {
    expect(validateAlmaRequest({ ...base, amount: 720 }, [], ORIGINS).ok).toBe(false);
    expect(validateAlmaRequest({ ...base, amount: 720 }, [720], ORIGINS).ok).toBe(true);
  });

  it("refuse un nombre d'échéances hors 1 à 4", () => {
    for (const installments_count of [0, 5, 12, 2.5, "3"]) {
      expect(validateAlmaRequest({ ...base, installments_count }, [], ORIGINS)).toEqual({ ok: false, error: "invalid_installments" });
    }
  });

  it("ne renvoie le client que vers le site de l'école", () => {
    const r = validateAlmaRequest(
      { ...base, return_url: "https://evil.example/x", cancel_url: "https://ecolet3p.fr/formations?x=1" }, [], ORIGINS,
    );
    expect(r.ok && r.value.returnUrl).toBe("https://ecolet3p.fr/formations?payment=success");
    expect(r.ok && r.value.cancelUrl).toBe("https://ecolet3p.fr/formations?x=1");
  });

  it("couvre tous les tarifs du catalogue proposés au paiement", () => {
    const catalogue = [
      ...formationsInitiales, ...formationsContinues, ...formationsPasserelles, ...formationsMobilite,
      formationRecupPoints, ...formationsComplementaires,
    ].map((f) => f.price);
    const packPrices = packs.flatMap((p) => Object.values(p).flatMap((v) =>
      Array.isArray(v) ? v.map((x: { prixPack?: number }) => x?.prixPack) : [(v as { prixPack?: number })?.prixPack])).filter((x) => typeof x === "number");
    expect(packPrices.length).toBeGreaterThan(0);
    for (const price of [...catalogue, ...packPrices, tarifs.initiale, tarifs.initialePremium, tarifs.passerelle]) {
      expect(PUBLISHED_PRICES, `tarif ${price}`).toContain(price);
    }
  });
});
