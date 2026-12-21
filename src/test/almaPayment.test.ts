import { describe, it, expect } from "vitest";
import tarifs from "@/data/tarifs.json";
import {
  formationsInitiales, formationsContinues, formationsPasserelles, formationsMobilite,
  formationsComplementaires, packs,
} from "@/data/offreCatalogueData";
import { validateAlmaRequest, almaOffers } from "@/lib/almaValidation";

const customer = {
  customer_first_name: "Élève",
  customer_last_name: "Exemple",
  customer_email: "test@example.invalid",
  customer_phone: "",
  installments_count: 3,
};

// Reproduire les libellés, identifiants et prix exacts des cartes CatalogueCard et PackCard.
const cards = [
  ...[
    ...formationsInitiales, ...formationsContinues, ...formationsPasserelles,
    ...formationsMobilite, ...formationsComplementaires,
  ].filter(f => f.price >= 150).map(f => ({
    id: f.id,
    legacyId: f.id.replace(/-(journee|soiree)$/, ""),
    title: f.title,
    fullTitle: f.format ? f.title + (f.format === "journee" ? " (Journée)" : " (Soirée)") : f.title,
    price: f.price,
  })),
  ...packs.flatMap(p => (["journee", "soiree"] as const).map(format => {
    const id = p.id + "-" + format;
    const title = p.title + (format === "journee" ? " (Journée)" : " (Soirée)");
    return { id, legacyId: id, title, fullTitle: title, price: p[format].prixPack };
  })),
];

describe("Alma — prix et désignation de la même offre", () => {
  it("couvre exactement les offres payables", () => {
    const premium = formationsInitiales.map(c => c.id.replace(/^initiale-/, "premium-"));
    expect(almaOffers.map(o => o.id).sort()).toEqual([...cards.map(c => c.id), ...premium].sort());
  });

  it.each(formationsInitiales)("accepte Premium sur référence exacte uniquement pour $id", card => {
    const offer_id = card.id.replace(/^initiale-/, "premium-");
    const title = card.title + " Premium" + (card.format === "journee" ? " (Journée)" : " (Soirée)");
    for (const installments_count of [2, 3, 4]) {
      const result = validateAlmaRequest({ ...customer, offer_id, installments_count });
      expect(result.ok && result.value.offer).toEqual({ id: offer_id, title, amountCents: tarifs.initialePremium * 100 });
    }
    expect(validateAlmaRequest({ ...customer, offer_id, amount: 990 }).ok).toBe(false);
    expect(validateAlmaRequest({ ...customer, amount: 1190, formation_title: title }).ok).toBe(false);
  });

  it.each(cards)("vérifie les deux formats de commande de $id", card => {
    const legacy = { formation_title: card.title, amount: card.price };
    for (const installments_count of [2, 3, 4]) {
      const current = validateAlmaRequest({ ...customer, ...legacy, installments_count });
      expect(current.ok && current.value.offer).toEqual({
        id: card.legacyId, title: card.title, amountCents: card.price * 100,
      });
      const next = validateAlmaRequest({ ...customer, offer_id: card.id, installments_count });
      expect(next.ok && next.value.offer).toEqual({
        id: card.id, title: card.fullTitle, amountCents: card.price * 100,
      });
    }
    const otherPrices = new Set(cards.map(c => c.price));
    otherPrices.delete(card.price);
    for (const amount of otherPrices) {
      expect(validateAlmaRequest({ ...customer, ...legacy, amount }).ok).toBe(false);
    }
  });

  it("refuse tout montant différent, manquant ou arrondi", () => {
    for (const amount of [0, -990, 720, 99000, 989.9999, 990.001, "990", null, undefined, Number.NaN]) {
      expect(validateAlmaRequest({ ...customer, formation_title: "Formation VTC", amount }).ok).toBe(false);
    }
  });

  it("refuse les offres inconnues et les commandes ambiguës", () => {
    const offer_id = "initiale-vtc-journee";
    for (const request of [
      {}, { amount: 990 }, { formation_title: "Autre", amount: 990 }, { offer_id: "inconnue" },
      { offer_id, amount: 990 }, { offer_id, formation_title: "Formation VTC" },
      { offer_id, return_url: "https://example.invalid" }, { offer_id, purchase_amount: 99000 },
    ]) {
      expect(validateAlmaRequest({ ...customer, ...request }).ok).toBe(false);
    }
  });

  it("conserve les échéanciers autorisés et contrôle les coordonnées", () => {
    const order = { ...customer, offer_id: "continue-vtc" };
    for (const installments_count of [1, 2, 3, 4]) {
      const r = validateAlmaRequest({ ...order, installments_count });
      expect(r.ok && r.value.installments).toBe(installments_count);
    }
    for (const installments_count of [0, 5, 2.5, "3", null]) {
      expect(validateAlmaRequest({ ...order, installments_count }).ok).toBe(false);
    }
    expect(validateAlmaRequest({ ...order, customer_email: "abc" }).ok).toBe(false);
    expect(validateAlmaRequest({ ...order, customer_phone: "06 00 00 00 00" }).ok).toBe(true);
    expect(validateAlmaRequest({ ...order, customer_phone: undefined }).ok).toBe(true);
  });
});
