import { describe, expect, it, vi } from "vitest";
import { almaOffers, validateAlmaRequest } from "@/lib/almaValidation";
import { handleCheckout } from "../../supabase/functions/create-alma-payment/handler.ts";
import { almaOffers as serverOffers, validateAlmaRequest as serverValidation } from "../../supabase/functions/create-alma-payment/validate.ts";

const fields = {
  customer_first_name: "Prénom Test", customer_last_name: "ESSAI",
  customer_email: "test@example.invalid", customer_phone: "06 00 00 00 00",
};
const order = { ...fields, offer_id: "premium-vtc-soiree", installments_count: 4 };
const site = "https://www.ecolet3p.fr";
const preview = "https://preview--ecolet3p.lovable.app";
const key = "sk_test_fixture";
const provider = {
  id: "fixture", url: "https://pay.sandbox.getalma.eu/fixture", processing_status: "awaiting_authorization",
  purchase_amount: 119000, installments_count: 4,
};

function request(body: unknown = order, origin = site) {
  return new Request("https://test.invalid", {
    method: "POST", headers: { "content-type": "application/json", Origin: origin }, body: JSON.stringify(body),
  });
}

it("garde les 37 références et la même validation sur le site et le serveur", () => {
  expect(almaOffers).toHaveLength(37);
  expect(new Set(almaOffers.map(o => o.id)).size).toBe(37);
  expect(serverOffers).toEqual(almaOffers);
});

describe("Parité entre la simulation et la requête Alma sans accès réseau", () => {
  it.each(almaOffers.flatMap(offer => [2,3,4].map(count => ({ offer, count }))))(
    "$offer.id en $count fois", async ({ offer, count }) => {
      const body = { ...fields, offer_id: offer.id, installments_count: count };
      const checked = validateAlmaRequest(body);
      expect(checked).toEqual(serverValidation(body));
      expect(checked.ok && checked.value.offer).toEqual(offer);
      const send = vi.fn(async (url: string | URL | Request, options?: RequestInit) => {
        expect(url).toBe("https://api.sandbox.getalma.eu/v1/payments");
        expect(options?.redirect).toBe("error");
        const { payment } = JSON.parse(String(options?.body));
        expect(payment).toMatchObject({
          installments_count: count, purchase_amount: offer.amountCents,
          custom_data: { offer_id: offer.id, formation_title: offer.title },
          return_url: preview + "/paiement?payment=return",
          customer_cancel_url: preview + "/paiement?payment=cancelled",
          failure_return_url: preview + "/paiement?payment=refused",
        });
        return Response.json({ ...provider, purchase_amount: offer.amountCents, installments_count: count });
      });
      const reply = await handleCheckout(request(body), { key, send });
      expect(send).toHaveBeenCalledOnce();
      expect(reply.status).toBe(200);
      expect(await reply.json()).toMatchObject({
        offer_id: offer.id, installments_count: count, purchase_amount: offer.amountCents,
        payment_url: provider.url, processing_status: "awaiting_authorization",
      });
    });
});

it.each([
  { processing_status: "canceled" }, { processing_status: "expired" }, { processing_status: "captured" },
  { state: "scored_no" }, { cancelation_reason: "requested_by_customer" },
  { installments_count: 3 }, { purchase_amount: 99000 }, { custom_data: { offer_id: "initiale-vtc-soiree" } },
  { id: "" }, { url: "https://pay.getalma.eu.example.invalid/" }, { url: "https://test@example.invalid/" },
  { url: "http://pay.getalma.eu/pay" }, { url: "https://test@pay.getalma.eu/pay" }, { url: "invalid" },
])("n’ouvre pas un paiement refusé, annulé ou incohérent %#", async invalid => {
  const send = vi.fn(async () => Response.json({ ...provider, ...invalid }));
  const reply = await handleCheckout(request(), { key, send });
  expect(reply.status).toBe(502);
  expect(await reply.json()).toEqual({ error: "payment_not_confirmed" });
  expect(send).toHaveBeenCalledOnce();
});

it("ne divulgue pas les détails du prestataire et ne relance jamais une requête incertaine", async () => {
  const send = vi.fn().mockResolvedValueOnce(Response.json(fields, { status: 422 })).mockRejectedValueOnce(new Error(key));
  for (const code of [502, 503]) {
    const reply = await handleCheckout(request(), { key, send });
    expect(reply.status).toBe(code);
    expect(await reply.json()).toEqual({ error: "payment_not_confirmed" });
    expect(reply.headers.get("cache-control")).toBe("no-store");
  }
  expect(send).toHaveBeenCalledTimes(2);
});

it("bloque les commandes ambiguës, les appels hors site et toute clé réelle en aperçu", async () => {
  const send = vi.fn();
  const live = { key: "sk_live_fixture", send };
  expect((await handleCheckout(request(order, preview), live)).status).toBe(403);
  expect((await handleCheckout(request(order, "https://example.invalid"), { key, send })).status).toBe(403);
  expect((await handleCheckout(request(), { key: "inconnue", send })).status).toBe(503);
  expect((await handleCheckout(request(), { key, mode: "live", send })).status).toBe(503);
  for (const invalid of [{ amount: 990 }, { formation_title: "VTC" }, { offer_id: "inconnue" }, { installments_count: 5 }]) {
    expect((await handleCheckout(request({ ...order, ...invalid }), { key, send })).status).toBe(400);
  }
  expect(send).not.toHaveBeenCalled();
});

describe("Dossier autorisé en mode réel avec prestataire fictif", () => {
  const code = "c".repeat(64);
  const approved = { amount_cents: 99000, order: { ...order, offer_id: "initiale-vtc-soiree" } };
  const key = "sk_live_fixture";
  const send = vi.fn(async () => Response.json({
    ...provider, url: "https://pay.getalma.eu/fixture", purchase_amount: 99000,
  }));
  it("refuse toute commande directe et toute altération du code avant l’appel réseau", async () => {
    const claim = vi.fn();
    for (const body of [order, { authorization_code: code, ...order }, { authorization_code: "court" }]) {
      expect((await handleCheckout(request(body), { key, claim, send })).status).toBe(403);
    }
    expect(claim).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
  it("refuse une autorisation inconnue, un montant différent ou une première échéance trop élevée", async () => {
    for (const invalid of [null, { ...approved, amount_cents: 1 },
      { ...approved, order: { ...approved.order, installments_count: 3 } }]) {
      const response = await handleCheckout(request({ authorization_code: code }), { key, send, claim: async () => invalid });
      expect(response.status).toBe(403);
    }
    expect(send).not.toHaveBeenCalled();
  });
  it("une seule demande avec l’offre et les coordonnées issues du dossier", async () => {
    const claim = vi.fn().mockResolvedValueOnce(approved).mockResolvedValue(null);
    const results = await Promise.all([0, 1].map(() =>
      handleCheckout(request({ authorization_code: code }), { key, claim, send })));
    expect(results.map(r => r.status).sort()).toEqual([200, 403]);
    expect(send).toHaveBeenCalledOnce();
    expect(await results[0].json()).toMatchObject({ purchase_amount: 99000, offer_id: "initiale-vtc-soiree" });
  });
});
