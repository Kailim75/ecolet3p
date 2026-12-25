import { afterEach, expect, it, vi } from "vitest";
import { bindTools } from "./toolsControls";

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
  expect(stubs.invoke).not.toHaveBeenCalled();
  stop();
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
