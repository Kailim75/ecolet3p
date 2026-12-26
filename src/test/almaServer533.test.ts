import { describe, expect, it, vi } from "vitest";
import { almaOffers, validateAlmaRequest } from "@/lib/almaValidation";
import { handleCheckout, handleSandboxFixture } from "../../supabase/functions/create-alma-payment/handler.ts";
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
  { state: "scored_no" }, { state: "paid" }, { state: "refunded" }, { state: "canceled" },
  { state: "unknown" }, { processing_status: undefined, state: undefined },
  { processing_status: "expired", state: "not_started" }, { cancelation_reason: "requested_by_customer" },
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

it.each(["not_ready", "not_started", "scored_yes", "scored_maybe"])(
  "accepte l’état d’attente %s avec ou sans statut de traitement", async state => {
    for (const processing_status of [undefined, "awaiting_authorization"]) {
      const send = async () => Response.json({ ...provider, state, processing_status });
      expect((await handleCheckout(request(), { key, send })).status).toBe(200);
    }
  },
);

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
  for (const invalid of [{ amount: 990 }, { formation_title: "VTC" }, { offer_id: "inconnue" }, { installments_count: 5 },
    { facture_id: "facture" }, { custom_data: { facture_id: "facture" } }]) {
    expect((await handleCheckout(request({ ...order, ...invalid }), { key, send })).status).toBe(400);
  }
  expect(send).not.toHaveBeenCalled();
});

describe("Dossier autorisé en mode réel avec prestataire fictif", () => {
  const code = "c".repeat(64);
  // Horaires du soir en UTC, juste après minuit à Paris, avant et après le passage à l’heure d’été.
  const approved_plan = [
    { due_date: "2027-03-19", purchase_amount: 24750 },
    { due_date: "2027-04-04", purchase_amount: 24750 },
    { due_date: "2027-04-27", purchase_amount: 24750 },
    { due_date: "2027-06-02", purchase_amount: 24750 },
  ];
  const plan = [
    "2027-03-18T23:01Z", "2027-04-03T22:01Z", "2027-04-26T22:01Z", "2027-06-01T22:01Z",
  ].map(stamp => ({
    due_date: Date.parse(stamp) / 1000, purchase_amount: 24750, original_purchase_amount: 24750,
    customer_fee: 0, customer_interest: 0, is_check: false, state: "pending",
  }));
  const approved = { amount_cents: 99000, approved_plan, order: { ...order, offer_id: "initiale-vtc-soiree" } };
  const facture_id = "00000000-0000-4000-8000-000000000001";
  const key = "sk_live_fixture";
  const valid = {
    ...provider, url: "https://pay.getalma.eu/fixture", purchase_amount: 99000,
    total_amount: 99000, payment_plan: plan,
  };
  const send = vi.fn(async () => Response.json(valid));
  it("refuse toute commande directe et toute altération du code avant l’appel réseau", async () => {
    const claim = vi.fn();
    for (const body of [order, { authorization_code: code, ...order }, { authorization_code: "court" },
      { authorization_code: code, facture_id }, { authorization_code: code, custom_data: { facture_id } }]) {
      expect((await handleCheckout(request(body), { key, mode: "live", claim, send })).status).toBe(403);
    }
    expect(claim).not.toHaveBeenCalled();
    expect(send).not.toHaveBeenCalled();
  });
  it("refuse une autorisation inconnue, un montant différent ou une première échéance trop élevée", async () => {
    for (const invalid of [null, { ...approved, amount_cents: 1 },
      { ...approved, facture_id: "invalide" }, { ...approved, facture_id: "00000000-0000-0000-0000-000000000000" },
      { ...approved, approved_plan: undefined }, { ...approved, approved_plan: approved_plan.slice(1) },
      { ...approved, approved_plan: [...approved_plan].reverse() },
      { ...approved, approved_plan: [{ ...approved_plan[0], due_date: "2027-02-30" }, ...approved_plan.slice(1)] },
      { ...approved, approved_plan: [{ ...approved_plan[0], purchase_amount: 24749 }, ...approved_plan.slice(1)] },
      { ...approved, approved_plan: approved_plan.map((item, i) => ({...item, purchase_amount: [39900,19700,19700,19700][i]})) },
      { ...approved, order: { ...approved.order, installments_count: 3 } }]) {
      const response = await handleCheckout(request({ authorization_code: code }), {
        key, mode: "live", send, claim: async () => invalid, recordPending: async () => true,
      });
      expect(response.status).toBe(403);
    }
    expect(send).not.toHaveBeenCalled();
  });
  it("une seule demande avec l’offre et les coordonnées issues du dossier", async () => {
    const claim = vi.fn().mockResolvedValueOnce(approved).mockResolvedValue(null);
    const recordPending = vi.fn().mockResolvedValue(true);
    const results = await Promise.all([0, 1].map(() =>
      handleCheckout(request({ authorization_code: code }), { key, mode: "live", claim, send, recordPending })));
    expect(results.map(r => r.status).sort()).toEqual([200, 403]);
    expect(send).toHaveBeenCalledOnce();
    expect(recordPending).toHaveBeenCalledOnce();
    expect(recordPending).toHaveBeenCalledWith(code, valid.id, null);
    expect(await results[0].json()).toMatchObject({ purchase_amount: 99000, offer_id: "initiale-vtc-soiree" });
  });

  it.each([null, facture_id])("ne transmet que la facture du centre et conserve la trace pour %s", async invoice => {
    const recordPending = vi.fn().mockResolvedValue(true);
    const transport = vi.fn(async (_url: string | Request | URL, init?: RequestInit) => {
      const { payment } = JSON.parse(String(init?.body));
      expect(payment.custom_data).toEqual({
        offer_id: approved.order.offer_id, formation_title: "Formation VTC (Soirée)",
        ...(invoice ? { facture_id: invoice } : {}),
      });
      return Response.json({ ...valid, custom_data: payment.custom_data });
    });
    const response = await handleCheckout(request({ authorization_code: code }), {
      key, mode: "live", claim: async () => ({ ...approved, facture_id: invoice }),
      send: transport, recordPending,
    });
    expect(response.status).toBe(200);
    expect(recordPending).toHaveBeenCalledWith(code, valid.id, invoice);
    const body = await response.text();
    expect(body).not.toContain(facture_id);
    expect(body).not.toContain("custom_data");
    expect(body).not.toContain(code);
  });

  it.each([
    {}, { custom_data: {} }, { custom_data: { facture_id: "00000000-0000-4000-8000-000000000002" } },
    { custom_data: { facture_id }, url: valid.url + "?ref=" + facture_id },
    { custom_data: { facture_id }, id: facture_id },
  ])("rejette toute divergence ou exposition de la facture %#", async invalid => {
    const recordPending = vi.fn();
    const response = await handleCheckout(request({ authorization_code: code }), {
      key, mode: "live", claim: async () => ({ ...approved, facture_id }),
      send: async () => Response.json({ ...valid, ...invalid }), recordPending,
    });
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({ error: "payment_not_confirmed" });
    expect(recordPending).not.toHaveBeenCalled();
  });

  it("n’utilise pas le code sans moyen de conserver la trace", async () => {
    const claim = vi.fn();
    const transport = vi.fn();
    const response = await handleCheckout(request({ authorization_code: code }), {
      key, mode: "live", claim, send: transport,
    });
    expect(response.status).toBe(503);
    expect(claim).not.toHaveBeenCalled();
    expect(transport).not.toHaveBeenCalled();
  });

  it("retient le lien en cas de refus ou d’échec de l’enregistrement sans relancer Alma", async () => {
    for (const recordPending of [vi.fn().mockResolvedValue(false), vi.fn().mockRejectedValue(new Error(facture_id))]) {
      const transport = vi.fn(async () => Response.json(valid));
      const response = await handleCheckout(request({ authorization_code: code }), {
        key, mode: "live", claim: async () => approved, send: transport, recordPending,
      });
      expect(response.status).toBe(503);
      expect(await response.json()).toEqual({ error: "payment_not_confirmed" });
      expect(recordPending).toHaveBeenCalledOnce();
      expect(transport).toHaveBeenCalledOnce();
    }
  });

  it("n’active pas le paiement réel avec la clé seule et réserve le code au mode explicite", async () => {
    const claim = vi.fn().mockResolvedValue(approved);
    const post = () => request({ authorization_code: code });
    const transport = vi.fn();
    expect((await handleCheckout(post(), { key, claim, send: transport })).status).toBe(503);
    expect((await handleCheckout(post(), { key: "sk_test_fixture", claim, send: transport })).status).toBe(403);
    expect(claim).not.toHaveBeenCalled();
    expect(transport).not.toHaveBeenCalled();
  });

  it.each([
    { payment_plan: undefined }, { payment_plan: plan.slice(1) }, { payment_plan: [...plan].reverse() },
    { payment_plan: [plan[1], ...plan.slice(1)] },
    { payment_plan: plan.map((item, i) => ({ ...item, purchase_amount: [39900,19700,19700,19700][i] })) },
    { url: "https://pay.sandbox.getalma.eu/fixture" }, { url: "https://autre.getalma.eu/fixture" },
    { total_amount: 99001 }, { custom_data: { facture_id } }, { id: "invalide " }, { id: "a".repeat(256) },
    ...[
      { customer_fee: 1 }, { customer_interest: 1 }, { customer_fee: undefined }, { is_check: true },
      { state: "paid" }, { state: "covered" }, { purchase_amount: 24751 }, { original_purchase_amount: 24800 },
      { total_amount: 24752 }, { due_date: plan[0].due_date - 120 }, { due_date: plan[0].due_date * 1000 },
      { due_date: plan[0].due_date + 86400 },
    ].map(delta => ({ payment_plan: [{ ...plan[0], ...delta }, ...plan.slice(1)] })),
  ])("exclut toute URL ou échéance non conforme au dossier %#", async invalid => {
    const response = await handleCheckout(request({ authorization_code: code }), {
      key, mode: "live", claim: async () => approved, send: async () => Response.json({ ...valid, ...invalid }),
      recordPending: async () => true,
    });
    expect(response.status).toBe(502);
    expect(await response.json()).toEqual({error:"payment_not_confirmed"});
  });

  it("réserve les essais avec code au banc local et au seul domaine de test", async () => {
    const claimFixture = vi.fn().mockResolvedValue(approved);
    const transport = vi.fn(async (url: string | Request | URL, init?: RequestInit) => {
      expect(url).toBe("https://api.sandbox.getalma.eu/v1/payments");
      expect(init?.redirect).toBe("error");
      expect(new Headers(init?.headers).get("Authorization")).toBe("Alma-Auth sk_test_fixture");
      return Response.json({ ...valid, url: provider.url });
    });
    const local = (origin = "http://localhost:5173") => request({authorization_code:code}, origin);
    const options = { key: "sk_test_fixture", send: transport, claimFixture, recordFixture: async () => true };
    for (const origin of [site, preview]) expect((await handleSandboxFixture(local(origin), options)).status).toBe(403);
    for (const wrong of [key, "", "inconnue"]) {
      expect((await handleSandboxFixture(local(), { ...options, key: wrong })).status).toBe(403);
    }
    expect(claimFixture).not.toHaveBeenCalled();
    expect(transport).not.toHaveBeenCalled();
    expect((await handleSandboxFixture(local(), options)).status).toBe(200);
    transport.mockResolvedValueOnce(Response.json(valid));
    expect((await handleSandboxFixture(local(), options)).status).toBe(502);
    expect((await handleCheckout(request(), { key: "sk_test_fixture", send: async () => Response.json({
      ...provider, url: valid.url,
    }) })).status).toBe(502);
  });
});
