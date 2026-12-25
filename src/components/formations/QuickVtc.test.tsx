import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";
import { COOKIE_CONSENT_KEY } from "@/lib/cookieConsent";
import { buildPayload } from "../../../supabase/functions/_shared/crmLeads";
import StepPreRegistrationForm from "./StepPreRegistrationForm";

const { insert } = vi.hoisted(() => ({ insert: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ insert }) },
}));
vi.mock("@/lib/publicSessions", async (original) => ({
  ...(await original<typeof import("@/lib/publicSessions")>()),
  fetchPublicSessions: vi.fn(),
}));

const session: PublicSession = {
  id: "00000000-0000-4000-8000-000000000001",
  start_date: "2027-01-11", end_date: "2027-01-12", start_time: "09:30", end_time: "17:30",
  web_mode: null, web_schedule: null, web_title: null, price_override: null,
  max_participants: 4, current_participants: 1, location: "Montrouge",
  formations: { title: "Formation continue VTC", category: "continue-vtc", price: 170 },
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-24T11:00Z"));
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Réseau interdit")));
  vi.stubEnv("PROD", true);
  vi.stubEnv("MODE", "production");
  vi.stubEnv("VITE_SUPABASE_URL", undefined);
  vi.stubEnv("VITE_CRM_LEADS_MODE", "live");
  vi.stubGlobal("location", new URL("https://ecolet3p.fr/formations/continue-vtc"));
  vi.stubGlobal("gtag", vi.fn());
  vi.stubGlobal("dataLayer", []);
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ analytics: true, marketing: true }));
  insert.mockResolvedValue({ error: null });
  vi.mocked(fetchPublicSessions).mockResolvedValue([session]);
});

afterEach(() => {
  cleanup();
  localStorage.removeItem(COOKIE_CONSENT_KEY);
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

function open(explicitOffer = true, row = session) {
  render(<StepPreRegistrationForm isOpen onClose={vi.fn()} explicitOffer={explicitOffer}
    category={row.formations.category} initialSession={row} />);
}

function complete() {
  for (const [label, value] of Object.entries({
    Nom: "Dupont", Prénom: "Camille", "Adresse e-mail": "camille@formation.invalid", Téléphone: "01 23 45 67 89",
    "Adresse postale": "3 rue Test", "Code postal": "01234", Ville: "Ville fictive",
    "Numéro de carte professionnelle": "075AB000123",
  })) fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

const submit = () => fireEvent.click(screen.getByRole("button", { name: "Demander une place" }));

it("enregistre le dossier et le choix VTC avec une seule conversion après succès", async () => {
  open();
  expect(screen.getAllByRole("textbox")).toHaveLength(8);
  submit();
  expect(screen.getByLabelText("Nom")).toHaveFocus();
  expect(fetchPublicSessions).not.toHaveBeenCalled();
  complete();
  const label = "Demander une place · Renouvellement · VTC - V6";
  expect(window.gtag).toHaveBeenCalledWith("event", "preregistration_start", expect.objectContaining({ event_label: label }));
  insert.mockResolvedValueOnce({ error: { code: "erreur" } });
  submit();
  expect(await screen.findByRole("alert")).toHaveTextContent("Enregistrement non confirmé");
  expect(screen.getByLabelText("Prénom")).toHaveValue("Camille");
  expect(window.gtag).toHaveBeenCalledTimes(1);
  submit();
  fireEvent.submit(screen.getByLabelText("Nom").closest("form")!);
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(fetchPublicSessions).toHaveBeenCalledWith({ id: session.id });
  expect(insert).toHaveBeenCalledTimes(2);
  const row = insert.mock.calls[1][0];
  expect(row.id).toBe(insert.mock.calls[0][0].id);
  expect(row.session_id).toBe(session.id);
  expect(row.message).toContain("Adresse postale : 3 rue Test\nCode postal : 01234\nVille : Ville fictive");
  const crm = buildPayload("pre_registrations", { ...row, created_at: new Date().toISOString() }, session);
  expect(crm).toMatchObject({ payload: {
    message: expect.stringMatching(/Numéro de carte professionnelle : 075AB000123$/),
    first_name: "Camille", last_name: "Dupont", phone: "0123456789", email: "camille@formation.invalid",
    formation_title: "Formation continue VTC", session_requested: expect.stringContaining("11/01/2027"),
  } });
  expect(JSON.stringify([window.dataLayer, vi.mocked(window.gtag).mock.calls])).not.toMatch(/075AB000123|3 rue Test/);
  expect(window.gtag).toHaveBeenCalledTimes(2);
  expect(window.gtag).toHaveBeenCalledWith("event", "conversion", expect.objectContaining({ transaction_id: row.id }));
  expect(window.dataLayer.filter(({ event }) => event === "form_submit")).toEqual([
    expect.objectContaining({ event_label: label }),
  ]);
  expect(fetch).not.toHaveBeenCalled();
});

it("refuse la demande si la dernière place disparaît avant la validation", async () => {
  open();
  complete();
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([{ ...session, current_participants: 4 }]);
  submit();
  expect(await screen.findByRole("alert")).toHaveTextContent("n’est plus disponible");
  expect(insert).not.toHaveBeenCalled();
  expect(window.gtag).toHaveBeenCalledTimes(1);
});

it.each([
  ["continue-vtc", "Formation continue VTC", 170],
  ["continue-taxi", "Formation continue Taxi", 250],
  ["mobilite-taxi", "Mobilité Taxi 75", 440],
] as const)("préserve les huit champs du parcours %s hors fiche", (category, title, price) => {
  open(false, { ...session, formations: { title, price, category } });
  expect(screen.getAllByRole("textbox")).toHaveLength(8);
  expect(screen.getByLabelText("Adresse postale")).toBeRequired();
  expect(screen.getByLabelText("Numéro de carte professionnelle")).toBeRequired();
});

it("ferme à minuit à Paris, même si les coordonnées ont été saisies la veille", async () => {
  open();
  complete();
  vi.setSystemTime(new Date("2027-01-10T23:00:00Z"));
  submit();
  expect(await screen.findByRole("alert")).toHaveTextContent("n’est plus disponible");
  expect(insert).not.toHaveBeenCalled();
});
