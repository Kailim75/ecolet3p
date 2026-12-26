import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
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

// Jeux de données synthétiques, distincts du planning publié. Aucune requête réseau.
const courses = [
  {
    category: "continue-taxi", label: "Taxi", crmTitle: "Formation continue Taxi",
    id: "00000000-0000-4000-8000-000000000002",
    start: "2030-01-21", end: "2030-01-22", period: "du 21/01/2030 au 22/01/2030",
  },
  {
    category: "continue-vmdtr", label: "Moto-taxi", crmTitle: "Formation continue VMDTR",
    id: "00000000-0000-4000-8000-000000000003",
    start: "2030-02-11", end: "2030-02-12", period: "du 11/02/2030 au 12/02/2030",
  },
] as const;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2030-01-01T11:00Z"));
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Réseau interdit")));
  vi.stubEnv("PROD", true);
  vi.stubEnv("MODE", "production");
  vi.stubEnv("VITE_SUPABASE_URL", undefined);
  vi.stubEnv("VITE_CRM_LEADS_MODE", "live");
  vi.stubGlobal("gtag", vi.fn());
  vi.stubGlobal("dataLayer", []);
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ analytics: true, marketing: true }));
  insert.mockResolvedValue({ error: null });
});

afterEach(() => {
  cleanup();
  localStorage.removeItem(COOKIE_CONSENT_KEY);
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

function open(row: PublicSession, explicitOffer = true) {
  const category = row.formations.category;
  vi.stubGlobal("location", new URL("https://ecolet3p.fr/formations/" + category + "?utm_source=demo&metier=vtc"));
  vi.mocked(fetchPublicSessions).mockResolvedValue([row]);
  render(<StepPreRegistrationForm isOpen onClose={vi.fn()} category={category}
    initialSession={row} explicitOffer={explicitOffer} />);
}

function complete() {
  for (const [label, value] of Object.entries({
    Nom: "Dupont", Prénom: "Camille", "Adresse e-mail": "camille@formation.invalid", Téléphone: "01 23 45 67 89",
    "Adresse postale": "3 rue Test", "Code postal": "01234", Ville: "Ville fictive",
    "Numéro de carte professionnelle": "075AB000123",
  })) fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

const submit = () => fireEvent.click(screen.getByRole("button", { name: "Demander une place" }));
const sent = () => window.dataLayer.filter(({ event }) => event === "form_submit");
const ads = () => vi.mocked(window.gtag).mock.calls.filter(([, name]) => name === "conversion");

function session({ id, start, end, crmTitle, category }: typeof courses[number]): PublicSession {
  return {
    id, start_date: start, end_date: end, start_time: "09:30", end_time: "17:30",
    web_mode: null, web_schedule: null, web_title: null, price_override: null,
    max_participants: 4, current_participants: 1, location: "Montrouge",
    formations: { title: crmTitle, category, price: 250 },
  };
}

describe.each(courses)("Renouvellement $label", (course) => {
  const { id, category, label, crmTitle, period } = course;
  const row = session(course);

  it("transmet le métier et la session au CRM, avec une seule mesure par étape malgré un double envoi", async () => {
    open(row);
    expect(screen.getAllByRole("textbox")).toHaveLength(8);
    expect(screen.getByLabelText("Adresse postale")).toBeRequired();
    expect(screen.getByLabelText("Numéro de carte professionnelle")).toBeRequired();
    complete();
    const eventLabel = "Demander une place · Renouvellement · " + label + " - V6";
    expect(window.gtag).toHaveBeenCalledWith("event", "preregistration_start", expect.objectContaining({
      event_label: eventLabel,
    }));
    expect(sent()).toHaveLength(0);
    expect(ads()).toHaveLength(0);
    const form = screen.getByLabelText("Nom").closest("form")!;
    submit();
    fireEvent.submit(form);
    expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
    expect(fetchPublicSessions).toHaveBeenCalledTimes(1);
    expect(fetchPublicSessions).toHaveBeenCalledWith({ id });
    expect(insert).toHaveBeenCalledTimes(1);
    const record = insert.mock.calls[0][0];
    expect(record).toMatchObject({ session_id: id, formation_title: crmTitle });
    expect(record.message).toMatch(/Prix affiché 250\s*€/);
    expect(record.message).toContain("Adresse postale : 3 rue Test\nCode postal : 01234\nVille : Ville fictive");
    const crm = buildPayload("pre_registrations", { ...record, created_at: new Date().toISOString() }, row);
    expect(crm).toMatchObject({ payload: {
      message: expect.stringMatching(/Numéro de carte professionnelle : 075AB000123$/),
      source_id: record.id, first_name: "Camille", last_name: "Dupont", phone: "0123456789",
      formation_title: crmTitle, session_requested: expect.stringContaining(period),
    } });
    expect(sent()).toEqual([expect.objectContaining({ event_label: eventLabel })]);
    expect(ads()).toEqual([["event", "conversion", expect.objectContaining({ transaction_id: record.id })]]);
    expect(JSON.stringify([window.dataLayer, vi.mocked(window.gtag).mock.calls])).not.toMatch(/075AB000123|3 rue Test/);
    expect(window.gtag).toHaveBeenCalledTimes(2);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("ne transmet pas de dossier sans numéro de carte depuis la fiche", () => {
    open(row);
    complete();
    const card = screen.getByLabelText("Numéro de carte professionnelle");
    fireEvent.change(card, { target: { value: "" } });
    submit();
    expect(card).toHaveFocus();
    expect(fetchPublicSessions).not.toHaveBeenCalled();
    expect(insert).not.toHaveBeenCalled();
    expect(ads()).toHaveLength(0);
  });

  it("rejette une demande restée ouverte après la veille, à minuit à Paris", async () => {
    const midnight = new Date(course.start + "T00:00:00+01:00");
    vi.setSystemTime(midnight.getTime() - 60_000);
    open(row);
    complete();
    vi.setSystemTime(midnight);
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("n’est plus disponible");
    expect(insert).not.toHaveBeenCalled();
    expect(sent()).toHaveLength(0);
    expect(ads()).toHaveLength(0);
  });

  it("refuse un tarif remplacé entre l’ouverture et la demande, sans enregistrement ni conversion", async () => {
    open(row);
    complete();
    vi.mocked(fetchPublicSessions).mockResolvedValueOnce([{ ...row, price_override: 170 }]);
    submit();
    expect(await screen.findByRole("alert")).toHaveTextContent("n’est plus disponible");
    expect(insert).not.toHaveBeenCalled();
    expect(sent()).toHaveLength(0);
    expect(ads()).toHaveLength(0);
  });

  it("écarte du changement de date une session au mauvais prix et une session d’un autre métier", async () => {
    open(row);
    vi.mocked(fetchPublicSessions).mockResolvedValueOnce([
      { ...row, price_override: 170 },
      { ...row, id: "00000000-0000-4000-8000-000000000004",
        formations: { ...row.formations, category: category === "continue-taxi" ? "continue-vmdtr" : "continue-taxi" } },
    ]);
    fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
    expect(await screen.findByText("Aucune date publiée pour le moment.")).toBeVisible();
    expect(screen.queryByRole("button", { name: /Demander une place/ })).not.toBeInTheDocument();
    expect(insert).not.toHaveBeenCalled();
    expect(sent()).toHaveLength(0);
    expect(ads()).toHaveLength(0);
  });
});

it("conserve les huit champs de la demande Taxi classique", () => {
  open(session(courses[0]), false);
  expect(screen.getAllByRole("textbox")).toHaveLength(8);
  expect(screen.getByLabelText("Adresse postale")).toBeRequired();
  expect(screen.getByLabelText("Numéro de carte professionnelle")).toBeRequired();
});
