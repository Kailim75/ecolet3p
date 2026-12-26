import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { COOKIE_CONSENT_KEY } from "@/lib/cookieConsent";
import InquiryForm, { leadMode, trackInquiryOpen } from "./InquiryForm";
import type { Inquiry } from "./types";

const { insert } = vi.hoisted(() => ({ insert: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ insert }) },
}));

beforeEach(() => {
  vi.stubEnv("PROD", true);
  vi.stubEnv("MODE", "production");
  vi.stubEnv("VITE_CRM_LEADS_MODE", undefined);
  vi.stubEnv("VITE_SUPABASE_URL", undefined);
  vi.stubGlobal("location", new URL("https://ecolet3p.fr/"));
  vi.stubGlobal("gtag", vi.fn());
  vi.stubGlobal("dataLayer", []);
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Réseau interdit")));
  insert.mockResolvedValue({ error: null });
});

afterEach(() => {
  cleanup();
  localStorage.removeItem(COOKIE_CONSENT_KEY);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it.each([
  ["https://ecolet3p.fr", "live"],
  ["https://www.ecolet3p.fr", "live"],
  ["http://www.ecolet3p.fr", "simulate"],
  ["https://ecolet3p.fr.example.org", "simulate"],
  ["https://preview--ecolet3p.lovable.app", "simulate"],
  ["https://ecolet3p.lovable.app", "simulate"],
  ["http://localhost:5173", "simulate"],
] as const)("vérifie l’origine %s avant toute écriture", (url, mode) => {
  vi.stubGlobal("location", new URL(url));
  expect(leadMode()).toBe(mode);
  vi.stubEnv("VITE_CRM_LEADS_MODE", "live");
  expect(leadMode()).toBe(mode);
  vi.stubEnv("PROD", false);
  expect(leadMode()).toBe("simulate");
});

it("respecte les réglages de simulation et isole les demandes de test", () => {
  vi.stubEnv("VITE_CRM_LEADS_MODE", "simulate");
  expect(leadMode()).toBe("simulate");
  vi.stubEnv("VITE_CRM_LEADS_MODE", "test");
  expect(leadMode()).toBe("simulate");
  vi.stubEnv("VITE_SUPABASE_URL", "https://sqnraqojjyfupblfggub.supabase.co");
  expect(leadMode()).toBe("test");
});

it.each([
  ["call", "tel:+33188750555"],
  ["whatsapp", "https://wa.me/33783787663"],
] as const)("active %s sur le site en ligne seulement", (type, href) => {
  const ui = <InquiryForm request={{ type }} onDone={vi.fn()} onChangeChoice={vi.fn()} onRefresh={vi.fn()} />;
  render(ui);
  expect(screen.getByRole("link")).toHaveAttribute("href", href);
  cleanup();
  vi.stubGlobal("location", new URL("https://preview--ecolet3p.lovable.app/"));
  render(ui);
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(screen.getByText(/Aucun appel/)).toBeVisible();
  expect(fetch).not.toHaveBeenCalled();
  expect(insert).not.toHaveBeenCalled();
});

function openForm(request: Inquiry = { type: "callback" }, technicalTest = false) {
  trackInquiryOpen(request);
  render(<InquiryForm request={request} onDone={vi.fn()} onChangeChoice={vi.fn()} onRefresh={vi.fn()} />);
  for (const [name, value] of Object.entries({
    Nom: "Martin", "Adresse e-mail": technicalTest ? "camille@example.com" : "camille@domaine.fr",
    Prénom: technicalTest ? "Essai" : "Camille",
    Téléphone: technicalTest ? "0639980001" : "0612345678",
  }))
    fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
}

it.each([
  { marketing: false, analytics: false },
  { marketing: false, analytics: true },
  { marketing: true, analytics: false },
  { marketing: true, analytics: true },
])(
  "relit les accords au succès, marketing $marketing et audience $analytics",
  async ({ marketing, analytics }) => {
    localStorage.setItem(
      COOKIE_CONSENT_KEY,
      JSON.stringify({ marketing: !marketing, analytics: !analytics }),
    );
    let done!: (response: { error: null }) => void;
    insert.mockReturnValueOnce(
      new Promise((resolve) => {
        done = resolve;
      }),
    );
    openForm();
    expect(screen.getByRole("link", { name: "Confidentialité" })).toHaveAttribute(
      "href",
      "/politique-de-confidentialite",
    );
    const label = "Être rappelé - V6";
    const open = { event: "cta_click", event_category: "CTA", event_label: label };
    const saved = { event: "form_submit", event_category: "Forms", event_label: label };
    fireEvent.click(screen.getByRole("button", { name: "Être rappelé" }));
    await waitFor(() => expect(insert).toHaveBeenCalledTimes(1));
    expect(window.gtag).not.toHaveBeenCalled();
    expect(window.dataLayer).toEqual(analytics ? [] : [open]);
    expect(insert.mock.calls[0][0]).toMatchObject({
      first_name: "Camille", phone: "0612345678", email: "camille@domaine.fr", last_name: "Martin", session_id: null,
    });
    expect(insert.mock.calls[0][0].message).not.toContain("ESSAI V5.2");
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ marketing, analytics }));
    done({ error: null });
    expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
    expect(window.gtag).toHaveBeenCalledTimes(marketing ? 1 : 0);
    if (marketing)
      expect(window.gtag).toHaveBeenCalledWith("event", "conversion", {
        send_to: expect.stringMatching(/^AW-/),
        transaction_id: insert.mock.calls[0][0].id,
        value: 1,
        currency: "EUR",
      });
    expect(window.dataLayer).toEqual(analytics ? [saved] : [open]);
    expect(fetch).not.toHaveBeenCalled();
  },
);

it("écarte un rappel fictif de la mesure de conversion en production", async () => {
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ marketing: true }));
  openForm({ type: "callback" }, true);
  fireEvent.click(screen.getByRole("button", { name: "Être rappelé" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(insert).toHaveBeenCalledOnce();
  expect(window.gtag).not.toHaveBeenCalled();
});

it.each(["simulate", "test"])("aucune mesure de demande en mode %s, même avec les accords", async (mode) => {
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ marketing: true, analytics: true }));
  if (mode === "simulate") vi.stubGlobal("location", new URL("https://preview--ecolet3p.lovable.app/"));
  else vi.stubEnv("VITE_SUPABASE_URL", "https://sqnraqojjyfupblfggub.supabase.co");
  openForm({ type: "callback" }, true);
  fireEvent.click(screen.getByRole("button", { name: "Être rappelé" }));
  expect(await screen.findByRole("status")).toBeVisible();
  expect(insert).toHaveBeenCalledTimes(mode === "test" ? 1 : 0);
  expect(window.gtag).not.toHaveBeenCalled();
  expect(window.dataLayer).toEqual([]);
});

it("distingue l’ouverture de la réussite sans doubler une demande après une erreur", async () => {
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ marketing: true, analytics: true }));
  insert.mockRejectedValueOnce(new Error("Connexion perdue"));
  openForm({ type: "alert", project: { kind: "renew", job: "taxi", sector: "92" }, month: "2027-03" });
  const button = screen.getByRole("button", { name: "Recevoir les dates" });
  fireEvent.click(button);
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(window.gtag).not.toHaveBeenCalled();
  expect(window.dataLayer).toHaveLength(1);
  fireEvent.click(button);
  fireEvent.submit(button.closest("form")!);
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  const label = "Dates de formation · Renouvellement · Taxi - V6";
  expect(window.dataLayer).toEqual([
    { event: "cta_click", event_category: "CTA", event_label: label },
    { event: "form_submit", event_category: "Forms", event_label: label },
  ]);
  expect(window.gtag).toHaveBeenCalledTimes(1);
});

it("classe la demande finale comme conseil si l’inscription en ligne n’a pas lieu", async () => {
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ analytics: true }));
  openForm({ type: "online", project: { kind: "bridge", job: "vtc", format: "online" } });
  fireEvent.change(screen.getByLabelText(/Avez-vous réussi/), { target: { value: "unknown" } });
  fireEvent.click(screen.getByRole("button", { name: "Demander conseil" }));
  expect(await screen.findByRole("status")).toBeVisible();
  expect(window.dataLayer[1]).toMatchObject({
    event: "form_submit",
    event_label: "Demander conseil · Passerelle · VTC - V6",
  });
});

it("assure l’ouverture et la confirmation même si les balises échouent", async () => {
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ marketing: true, analytics: true }));
  const fail = () => {
    throw new Error("Mesure bloquée");
  };
  vi.stubGlobal("gtag", fail);
  window.dataLayer.push = fail;
  openForm();
  fireEvent.click(screen.getByRole("button", { name: "Être rappelé" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(insert).toHaveBeenCalledTimes(1);
});

it.each([true, false])("sépare le service élèves des prospects Ads, accord audience %s", async (analytics) => {
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ marketing: true, analytics }));
  openForm({ type: "retry", exam: "practice", project: { kind: "initial", job: "vtc", format: "online" } });
  fireEvent.click(screen.getByRole("button", { name: "Être rappelé" }));
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(insert).toHaveBeenCalledOnce();
  expect(window.gtag).not.toHaveBeenCalled();
  expect(window.dataLayer).toEqual(analytics ? [
    { event: "cta_click", event_category: "CTA", event_label: "Service élèves - V6" },
    { event: "student_service_request", event_category: "Support", event_label: "V6" },
  ] : []);
});

it("ouvre le téléphone et prépare le message WhatsApp sans envoyer de demande ni de conversion", async () => {
  const { default: ContactLink } = await import("./ContactLink");
  const ctx = { kind: "initial", job: "taxi", format: "night", sector: "92" } as const;
  const onPreview = vi.fn();
  render(<>
    <ContactLink channel="call" onPreview={onPreview} />
    <ContactLink channel="whatsapp" project={ctx} onPreview={onPreview} />
  </>);
  expect(screen.getByRole("link", { name: "Appeler" })).toHaveAttribute("href", "tel:+33188750555");
  const href = new URL(screen.getByRole("link", { name: "WhatsApp" }).getAttribute("href")!);
  expect(href.origin).toBe("https://wa.me");
  expect(href.searchParams.get("text")).toContain("formation initiale Taxi 92 le soir");
  expect(insert).not.toHaveBeenCalled();
  expect(window.gtag).not.toHaveBeenCalled();
  expect(window.dataLayer).toEqual([]);
});
