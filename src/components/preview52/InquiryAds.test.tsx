import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Database } from "@/integrations/supabase/types";
import { COOKIE_CONSENT_KEY } from "@/lib/cookieConsent";
import InquiryForm from "./InquiryForm";

type Registration = Database["public"]["Tables"]["pre_registrations"]["Insert"];
const { insert, gtag } = vi.hoisted(() => ({
  insert: vi.fn<(row: Registration) => Promise<{ error: null | { code: string } }>>(),
  gtag: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }) } }));

// Exercer le chemin de production sans charger Google ni écrire dans la base.
beforeEach(() => {
  vi.stubEnv("MODE", "production");
  vi.stubEnv("PROD", true);
  vi.stubEnv("VITE_SUPABASE_URL", undefined);
  vi.stubEnv("VITE_CRM_LEADS_MODE", "live");
  vi.stubGlobal("location", new URL("https://ecolet3p.fr/"));
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Réseau interdit")));
  vi.stubGlobal("gtag", gtag);
  vi.stubGlobal("dataLayer", []);
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ analytics: true, marketing: true }));
  insert.mockResolvedValue({ error: null });
});

afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const label = "Préparer mon inscription en ligne · Première carte · VTC - V6";
const start = ["event", "preregistration_start", {
  send_to: "G-132135YEV7", event_category: "Forms", event_label: label,
}];
const submit = { event: "form_submit", event_category: "Forms", event_label: label };

function fill(overrides: Record<string, string> = {}) {
  render(<InquiryForm
    request={{ type: "online", project: { job: "vtc", kind: "initial", format: "online" } }}
    onDone={vi.fn()} onChangeChoice={vi.fn()} onRefresh={vi.fn()}
  />);
  const fields = {
    Nom: "Martin", Prénom: "Camille", "Adresse e-mail": "camille@domaine.fr",
    Téléphone: "0612345678", "Adresse postale": "12 rue des Lilas", "Code postal": "92120",
    Ville: "Montrouge", ...overrides,
  };
  for (const [name, value] of Object.entries(fields)) {
    fireEvent.change(screen.getByLabelText(name), { target: { value } });
  }
  return screen.getByRole("button", { name: "Préparer mon inscription" });
}

it.each([
  { Nom: "ESSAI MOBILE NE PAS TRAITER" },
  { Prénom: "Test technique" },
  { "Adresse e-mail": "testads12112026@domaine.fr" },
  { "Adresse e-mail": "essai.mobile@example.com" },
  { Téléphone: "06 39 98 00 64" },
])("préserve la mesure GA4 et exclut l’essai %j de Google Ads, même avec consentement", async (fields) => {
  fireEvent.click(fill(fields));
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(insert).toHaveBeenCalledTimes(1);
  expect(gtag.mock.calls).toEqual([start]);
  expect(window.dataLayer).toEqual([submit]);
  expect(fetch).not.toHaveBeenCalled();
});

it("réutilise l’identifiant après échec et ne convertit qu’une fois après un double envoi", async () => {
  insert.mockRejectedValueOnce(new Error("Réponse perdue"));
  const button = fill();
  fireEvent.click(button);
  expect(await screen.findByRole("alert")).toHaveTextContent(/non confirmé/i);
  expect(gtag.mock.calls).toEqual([start]);
  expect(window.dataLayer).toHaveLength(0);

  const id = insert.mock.calls[0][0].id;
  expect(id).toMatch(/^[a-f\d]{8}-(?:[a-f\d]{4}-){3}[a-f\d]{12}$/i);
  fireEvent.click(button);
  fireEvent.submit(button.closest("form")!);
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(insert).toHaveBeenCalledTimes(2);
  expect(insert.mock.calls[1][0].id).toBe(id);
  expect(gtag.mock.calls).toEqual([start, ["event", "conversion", {
    send_to: "AW-18546542995/etILCIrlgq8dEJOT14tF", transaction_id: id, value: 1, currency: "EUR",
  }]]);
  expect(window.dataLayer).toEqual([submit]);
  expect(fetch).not.toHaveBeenCalled();
});

it("ne compte pas une nouvelle conversion quand la base refuse un doublon", async () => {
  insert.mockRejectedValueOnce(new Error("Réponse perdue")).mockResolvedValueOnce({ error: { code: "23505" } });
  const button = fill();
  fireEvent.click(button);
  expect(await screen.findByRole("alert")).toHaveTextContent(/non confirmé/i);
  fireEvent.click(button);
  expect(await screen.findByText(/déjà enregistrée/i)).toBeVisible();
  expect(insert).toHaveBeenCalledTimes(2);
  expect(insert.mock.calls[1][0].id).toBe(insert.mock.calls[0][0].id);
  expect(gtag.mock.calls).toEqual([start]);
  expect(window.dataLayer).toHaveLength(0);
  expect(fetch).not.toHaveBeenCalled();
});

it("relit le consentement au retour de la base même si la balise reste chargée", async () => {
  insert.mockImplementationOnce(async () => {
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ analytics: true, marketing: false }));
    return { error: null };
  });
  fireEvent.click(fill());
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(gtag.mock.calls).toEqual([start]);
  expect(window.dataLayer).toEqual([submit]);
  expect(fetch).not.toHaveBeenCalled();
});
