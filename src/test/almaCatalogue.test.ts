import { describe, expect, it } from "vitest";
import { almaOffers } from "../../supabase/functions/_shared/almaCatalogue";
import {
  formationsInitiales, formationsContinues, formationsPasserelles,
  formationsMobilite, formationsComplementaires, packs,
} from "@/data/offreCatalogueData";

const catalogue = [
  ...formationsInitiales, ...formationsContinues, ...formationsPasserelles,
  ...formationsMobilite, ...formationsComplementaires,
].filter(f => f.price >= 150);

const displayedOffers = [
  ...catalogue.map(f => ({ id: f.id, price: f.price, title: f.title })),
  ...packs.flatMap(pack => (["journee", "soiree"] as const).map(format => ({
    id: pack.id + "-" + format, price: pack[format].prixPack, title: pack.title,
  }))),
];

describe("Paiement Alma du catalogue public", () => {
  it("n'autorise que les références affichées et exclut les doublons", () => {
    expect(almaOffers.map(o => o.id).sort()).toEqual(displayedOffers.map(o => o.id).sort());
    expect(new Set(almaOffers.map(o => o.id)).size).toBe(almaOffers.length);
  });
  it.each(displayedOffers)("concordance du tarif serveur et de la fiche $id", ({ id, price, title }) => {
    const offer = almaOffers.find(o => o.id === id);
    expect(offer?.amountCents).toBe(Math.round(price * 100));
    expect(offer?.title).toContain(title);
  });
});
