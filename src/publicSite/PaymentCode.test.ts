import { afterEach, expect, it, vi } from "vitest";
import { bindTools } from "./toolsControls";
import { pendingCheckoutURL } from "@/lib/almaValidation";

const stubs = vi.hoisted(() => ({ invoke: vi.fn(), preview: false }));
vi.mock("@/lib/sitePreview", () => ({ isSitePreview: () => stubs.preview }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: stubs.invoke } } }));

function mount() {
  const page = document.createElement("section");
  page.dataset.psTool = "payment";
  page.innerHTML = `<div data-payment-return><span data-payment-label></span></div>
    <div data-payment-example></div><input data-alma-code type="password">
    <button data-alma-open></button><span data-alma-status></span>`;
  const stop = bindTools(page);
  return { stop, input: page.querySelector("input")!, button: page.querySelector("button")!,
    status: page.querySelector("[data-alma-status]")! };
}

afterEach(() => {
  stubs.preview = false;
  stubs.invoke.mockReset();
});

it("ne consulte aucun dossier dans un aperçu ou avec un code incomplet", () => {
  const { stop, input, button, status } = mount();
  input.value = "abc";
  button.click();
  expect(status.textContent).toContain("complet");
  stubs.preview = true;
  input.value = "a".repeat(64);
  button.click();
  expect(status.textContent).toContain("Essai privé");
  expect(input.value).toBe("");
  expect(stubs.invoke).not.toHaveBeenCalled();
  stop();
});

const pending = {
  payment_url: "https://pay.getalma.eu/essai", payment_id: "payment_essai",
  processing_status: "awaiting_authorization", state: "not_started",
  offer_id: "initiale-vtc-soiree", purchase_amount: 99000, installments_count: 4,
};

it("vérifie l’état, l’offre et le domaine de règlement avant la redirection", () => {
  for (const state of ["not_ready", "not_started", "scored_yes", "scored_maybe"]) {
    expect(pendingCheckoutURL({ ...pending, state })).toBe(pending.payment_url);
  }
  for (const change of [
    { state: "paid" }, { state: "scored_no" }, { state: "canceled" }, { state: "refunded" },
    { processing_status: "captured" }, { payment_id: " " }, { payment_id: 1 },
    { offer_id: "continue-vtc" }, { installments_count: 3 }, { purchase_amount: 99001 },
    { payment_url: "https://pay.sandbox.getalma.eu/essai" }, { payment_url: "https://autre.getalma.eu/essai" },
    { payment_url: "https://test@pay.getalma.eu/essai" },
  ]) expect(pendingCheckoutURL({ ...pending, ...change })).toBeNull();
});

it("accepte Entrée, évite un second envoi et ignore une réponse après un retour arrière", async () => {
  const { stop, input, button, status } = mount();
  let resolve!: (value: { data: typeof pending }) => void;
  const request = new Promise<{ data: typeof pending }>(done => { resolve = done; });
  stubs.invoke.mockReturnValueOnce(request);
  const assign = vi.fn();
  vi.stubGlobal("location", { ...window.location, assign });
  try {
    input.value = "b".repeat(64);
    input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
    button.click();
    await vi.waitFor(() => expect(stubs.invoke).toHaveBeenCalledOnce());
    window.dispatchEvent(new PageTransitionEvent("pagehide", { persisted: true }));
    window.dispatchEvent(new PageTransitionEvent("pageshow", { persisted: true }));
    resolve({ data: pending });
    await request;
    expect(button.disabled).toBe(false);
    expect(input.value).toBe("");
    expect(status.textContent).toContain("Aucun règlement confirmé");
    expect(assign).not.toHaveBeenCalled();
  } finally {
    stop();
    vi.unstubAllGlobals();
  }
});

it("envoie le code seul une fois, l’efface et refuse une réponse incomplète", async () => {
  stubs.invoke.mockResolvedValue({ data: { payment_url: "https://pay.getalma.eu/essai" } });
  const { stop, input, button, status } = mount();
  input.value = "A".repeat(64);
  button.click();
  button.click();
  expect(input.value).toBe("");
  await vi.waitFor(() => expect(status.textContent).toContain("Aucun règlement"));
  expect(stubs.invoke).toHaveBeenCalledExactlyOnceWith("create-alma-payment",
    { body: { authorization_code: "a".repeat(64) } });
  expect(button.disabled).toBe(false);
  stop();
});
