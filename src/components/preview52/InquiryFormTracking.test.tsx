import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { COOKIE_CONSENT_KEY } from "@/lib/cookieConsent";
import InquiryForm, { type InquiryDraft } from "./InquiryForm";

const { insert } = vi.hoisted(() => ({ insert: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ insert }) },
}));

beforeEach(() => {
  vi.stubEnv("PROD", true);
  vi.stubEnv("MODE", "production");
  vi.stubEnv("VITE_SUPABASE_URL", undefined);
  vi.stubEnv("VITE_CRM_LEADS_MODE", "live");
  vi.stubGlobal("location", new URL("https://ecolet3p.fr/"));
  vi.stubGlobal("gtag", vi.fn());
  vi.stubGlobal("dataLayer", []);
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ analytics: true, marketing: false }));
});

afterEach(() => {
  cleanup();
  localStorage.removeItem(COOKIE_CONSENT_KEY);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function open(draftRef?: { current: InquiryDraft | null }) {
  return render(<InquiryForm
    request={{ type: "online", project: { job: "vtc", kind: "initial", format: "online" } }}
    draftRef={draftRef}
    onDone={vi.fn()} onChangeChoice={vi.fn()} onRefresh={vi.fn()}
  />);
}

const fill = (name: string, value: string) =>
  fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });

it("mesure la première saisie, puis uniquement l’enregistrement confirmé, sans coordonnées ni doublon", async () => {
  insert.mockResolvedValueOnce({ error: { code: "erreur" } }).mockResolvedValueOnce({ error: null });
  const draft = { current: null };
  const page = open(draft);
  expect(screen.getByText("7 champs obligatoires")).toBeVisible();
  fireEvent.focus(screen.getByLabelText("Nom"));
  expect(window.gtag).not.toHaveBeenCalled();
  fill("Nom", "Essai");
  const label = "Préparer mon inscription en ligne · Première carte · VTC - V6";
  expect(window.gtag).toHaveBeenCalledWith("event", "preregistration_start", {
    send_to: "G-132135YEV7", event_category: "Forms", event_label: label,
  });
  fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
  page.unmount();
  open(draft);
  expect(screen.getByLabelText("Nom")).toHaveValue("Essai");
  fill("Prénom", "Camille");
  fill("Téléphone", "0639980001");
  fill("Adresse e-mail", "test@example.com");
  fill("Adresse postale", "12 rue des Essais");
  fill("Code postal", "92120");
  fill("Ville", "Montrouge");
  const submit = screen.getByRole("button", { name: "Préparer mon inscription" });
  fireEvent.click(submit);
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(window.dataLayer).toEqual([]);
  fireEvent.click(submit);
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(window.gtag).toHaveBeenCalledTimes(1);
  expect(window.dataLayer).toEqual([{ event: "form_submit", event_category: "Forms", event_label: label }]);
});

function fillMobileContact() {
  fill("Nom", "Essai");
  fill("Prénom", "Camille");
  fill("Téléphone", "0639980001");
  fill("Adresse e-mail", "test@example.com");
}

function nextStep() {
  fireEvent.click(screen.getByRole("button", { name: "Continuer" }));
  expect(screen.getByLabelText("Adresse postale")).toBeVisible();
}

it("mesure le passage mobile vers l’adresse dans GA4 avec le seul libellé de la formation", () => {
  vi.stubGlobal("innerWidth", 390);
  open();
  fillMobileContact();
  expect(window.gtag).toHaveBeenCalledTimes(1);
  nextStep();
  expect(window.gtag).toHaveBeenCalledTimes(2);
  expect(window.gtag).toHaveBeenLastCalledWith("event", "preregistration_step_2", {
    send_to: "G-132135YEV7", event_category: "Forms",
    event_label: "Préparer mon inscription en ligne · Première carte · VTC - V6",
  });
  expect(window.dataLayer).toEqual([]);
  expect(insert).not.toHaveBeenCalled();
});

it("relit le consentement au passage à la deuxième étape sans rejouer un passage refusé", () => {
  vi.stubGlobal("innerWidth", 390);
  open();
  fillMobileContact();
  expect(window.gtag).toHaveBeenCalledTimes(1);
  localStorage.removeItem(COOKIE_CONSENT_KEY);
  nextStep();
  fireEvent.click(screen.getByRole("button", { name: "Retour" }));
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ analytics: true }));
  nextStep();
  expect(window.gtag).toHaveBeenCalledTimes(1);
});

it.each(["refus", "retrait", "aperçu", "essai"])("aucune mesure de début ni de deuxième étape en cas de %s", (mode) => {
  vi.stubGlobal("innerWidth", 390);
  if (mode === "aperçu") vi.stubGlobal("location", new URL("https://preview--ecolet3p.lovable.app/"));
  if (mode === "essai") vi.stubEnv("VITE_SUPABASE_URL", "https://sqnraqojjyfupblfggub.supabase.co");
  open();
  if (mode === "refus") localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ marketing: true }));
  if (mode === "retrait") localStorage.removeItem(COOKIE_CONSENT_KEY);
  fillMobileContact();
  nextStep();
  expect(window.gtag).not.toHaveBeenCalled();
  expect(window.dataLayer).toEqual([]);
});

it("la saisie et le passage à l’adresse restent possibles quand la mesure d’audience est bloquée", () => {
  vi.stubGlobal("innerWidth", 390);
  vi.stubGlobal("gtag", () => { throw new Error("Mesure bloquée"); });
  open();
  fillMobileContact();
  expect(screen.getByLabelText("Nom")).toHaveValue("Essai");
  nextStep();
});
