import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { buildPayload } from "../../supabase/functions/_shared/crmLeads";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";
import PreRegistrationForm from "@/components/formations/PreRegistrationForm";
import StepPreRegistrationForm from "@/components/formations/StepPreRegistrationForm";
import FormationsSessionsSection from "@/components/formations/FormationsSessionsSection";

const { insert, conversion } = vi.hoisted(() => ({ insert: vi.fn(), conversion: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: (table: string) => {
      expect(table).toBe("pre_registrations");
      return { insert };
    },
  },
}));
vi.mock("@/lib/trackConversion", () => ({ trackLeadConversion: conversion }));
vi.mock("@/lib/publicSessions", async (original) => ({
  ...(await original<typeof import("@/lib/publicSessions")>()),
  fetchPublicSessions: vi.fn(),
}));

const feb: PublicSession = {
  id: "session-fevrier",
  start_date: "2027-02-08",
  end_date: "2027-02-19",
  start_time: "18:00",
  end_time: "21:30",
  web_mode: null,
  web_schedule: null,
  web_title: null,
  location: "Montrouge",
  max_participants: 12,
  current_participants: 0,
  price_override: null,
  formations: { title: "Formation VTC", category: "vtc", price: 990 },
};
const jan = { ...feb, id: "session-janvier", start_date: "2027-01-11", end_date: "2027-01-22" };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-21T08:30:00Z"));
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Réseau inaccessible")));
  vi.stubGlobal("innerWidth", 390);
  vi.stubEnv("VITE_CRM_LEADS_MODE", "simulate");
  vi.mocked(fetchPublicSessions).mockResolvedValue([feb]);
  insert.mockResolvedValue({ error: null });
});
afterEach(() => {
  cleanup();
  expect(conversion).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function catalogue(id: string) {
  return render(
    <PreRegistrationForm
      isOpen
      onClose={vi.fn()}
      offerId={id}
      formationTitle="Offre de test"
      formationDuration="2 jours"
    />,
  );
}

function click(name: string | RegExp) {
  fireEvent.click(within(screen.getByRole("dialog")).getByRole("button", { name }));
}

function fill(withAddress = true, withCard = false) {
  const values = {
    Nom: "Essai",
    Prénom: "Camille",
    "Adresse e-mail": "test@example.com",
    Téléphone: "0639980012",
    ...(withAddress
      ? { "Adresse postale": "3 rue Test", "Code postal": "01234", Ville: "Ville fictive" }
      : {}),
    ...(withCard ? { "Numéro de carte professionnelle": "075AB002" } : {}),
  };
  expect(screen.getAllByRole("textbox")).toHaveLength(4);
  for (const [name, value] of Object.entries(values)) {
    if (name === "Adresse postale") {
      expect(screen.getByText(/Étape 1 sur 2/)).toBeInTheDocument();
      expect(screen.queryByRole("textbox", { name })).toBeNull();
      click("Continuer");
      expect(insert).not.toHaveBeenCalled();
      expect(conversion).not.toHaveBeenCalled();
      expect(screen.getByText(/Étape 2 sur 2/)).toBeInTheDocument();
      expect(screen.getAllByRole("textbox")).toHaveLength(withCard ? 4 : 3);
    }
    const field = screen.getByRole("textbox", { name });
    expect(field).toBeRequired();
    fireEvent.change(field, { target: { value } });
  }
}

it("met février avant janvier, exige une déclaration avant les coordonnées et ne transmet rien en aperçu", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([jan, feb]).mockResolvedValue([jan]);
  render(
    <MemoryRouter>
      <FormationsSessionsSection />
    </MemoryRouter>,
  );
  const cards = await screen.findAllByRole("article");
  expect(cards[0]).toHaveTextContent("février");
  expect(cards[1]).not.toHaveTextContent("12 places");
  expect(cards[1]).toHaveTextContent("Inscriptions à l’écrit closes");
  fireEvent.click(within(cards[1]).getByRole("button", { name: "Déjà inscrit à l’écrit" }));
  expect(screen.queryByRole("textbox")).toBeNull();
  click("Oui, mon dossier est validé");
  expect(screen.getByText("Dossier CMA déclaré validé.")).toBeInTheDocument();
  fill();
  click("Demander une place");
  await screen.findByText("Demande simulée");
  expect(fetchPublicSessions).toHaveBeenLastCalledWith({ id: jan.id });
  expect(insert).not.toHaveBeenCalled();
});

it("après un refus de la question CMA, propose les autres dates sans substituer la session", async () => {
  render(<StepPreRegistrationForm category="vtc" initialSession={jan} isOpen onClose={vi.fn()} />);
  click("Non, voir les autres dates");
  await screen.findByRole("button", { name: /février/ });
  expect(screen.queryByRole("textbox")).toBeNull();
  expect(insert).not.toHaveBeenCalled();
});

it("respecte la formule soir, revérifie le prix avant envoi et bloque la place modifiée", async () => {
  vi.mocked(fetchPublicSessions)
    .mockResolvedValueOnce([{ ...feb, id: "jour", start_time: "09:30" }, feb])
    .mockResolvedValue([{ ...feb, price_override: 1200 }]);
  catalogue("initiale-vtc-soiree");
  fireEvent.click(await screen.findByRole("button", { name: /février/ }));
  fill();
  click("Demander une place");
  expect(await screen.findByRole("alert")).toHaveTextContent(/plus disponible/);
  expect(fetchPublicSessions).toHaveBeenLastCalledWith({ id: feb.id });
  expect(insert).not.toHaveBeenCalled();
});

it.each([
  ["continue-taxi", "continue-taxi", "Formation continue Taxi", "75"],
  ["continue-vtc", "continue-vtc", "Formation continue VTC", "75"],
  ["renouvellement-carte-pro", "continue-taxi", "Formation continue Taxi", "75"],
  ["mobilite-75", "mobilite-taxi", "Mobilité Taxi", "75"],
  ["mobilite-92", "mobilite-taxi", "Mobilité Taxi", "92"],
  ["initiale-vtc-soiree", "vtc", "VTC", ""],
  ["initiale-taxi-soiree", "taxi", "TAXI", ""],
  ["initiale-vmdtr-soiree", "vmdtr", "VMDTR", ""],
])(
  "transfère les champs et la session pour %s à la frontière CRM simulée",
  async (id, category, title, district) => {
    vi.stubEnv("VITE_CRM_LEADS_MODE", "test");
    const needsCard = !id.startsWith("initiale-");
    const row = {
      ...feb,
      id: crypto.randomUUID(),
      formations: { category, title: title + " " + district, price: category === "mobilite-taxi" ? 440 : category === "continue-vtc" ? 170 : 250 },
    };
    vi.mocked(fetchPublicSessions)
      .mockResolvedValueOnce([
        { ...feb, start_time: "09:30" },
        {
          ...row,
          id: "autre",
          formations: { ...row.formations, title: title + (district === "92" ? " 75" : " 92") },
          start_date: "2027-03-03",
          end_date: "2027-03-04",
        },
        row,
      ])
      .mockResolvedValue([row]);
    catalogue(id);
    fireEvent.click(await screen.findByRole("button", { name: /février/ }));
    fill(true, needsCard);
    click("Demander une place");
    await screen.findByText("Demande enregistrée");
    expect(insert).toHaveBeenCalledTimes(1);
    const record = insert.mock.calls[0][0];
    expect(record).toMatchObject({
      session_id: row.id,
      formation_title: title,
      first_name: "Camille",
      last_name: "Essai",
      email: "test@example.com",
      phone: "0639980012",
    });
    const output = buildPayload(
      "pre_registrations",
      { ...record, created_at: new Date().toISOString() },
      row,
    );
    if (!("payload" in output)) throw new Error("Demande ignorée par la file de transfert");
    const { payload } = output;
    expect(payload).toMatchObject({
      source_id: record.id,
      source_table: "pre_registrations",
      formation_title: title,
      session_requested: "Demander une place — Session du 08/02/2027 au 19/02/2027, 18:00–21:30",
    });
    expect(payload.message).toContain("Adresse postale : 3 rue Test\nCode postal : 01234\nVille : Ville fictive");
    if (needsCard) expect(payload.message).toContain("Numéro de carte professionnelle : 075AB002");
    else expect(payload.message).not.toContain("Numéro de carte");
    if (category === "mobilite-taxi") expect(payload.message).toContain("Secteur Taxi " + district);
  },
);

it("ne bascule pas une FCO vers l’initiale si la lecture échoue", async () => {
  vi.mocked(fetchPublicSessions).mockRejectedValueOnce(new Error("hors ligne"));
  render(
    <StepPreRegistrationForm
      category="continue-vtc"
      defaultFormation="Formation continue VTC"
      isOpen
      onClose={vi.fn()}
    />,
  );
  await screen.findByRole("alert");
  expect(screen.queryByRole("textbox")).toBeNull();
  click("Recevoir les prochaines dates");
  expect(screen.getByText(/Renouvellement VTC/)).toBeInTheDocument();
  fill(false);
  click("Recevoir les dates");
  await screen.findByText("Demande simulée");
  expect(insert).not.toHaveBeenCalled();
});

it("conserve l'offre des packs même sans session, puis efface la saisie après abandon", async () => {
  vi.stubEnv("VITE_CRM_LEADS_MODE", "test");
  const props = {
    formationTitle: "Pack Double Activité — Soirée",
    formationDuration: "Soirée",
    onClose: vi.fn(),
  };
  const view = render(<PreRegistrationForm {...props} isOpen />);
  fill(false);
  view.rerender(<PreRegistrationForm {...props} isOpen={false} />);
  view.rerender(<PreRegistrationForm {...props} isOpen />);
  expect(screen.getByRole("textbox", { name: "Nom" })).toHaveValue("");
  fill(false);
  click("Envoyer ma demande");
  await screen.findByText("Demande enregistrée");
  expect(insert).toHaveBeenCalledWith(
    expect.objectContaining({ formation_title: props.formationTitle, session_id: null }),
  );
});

it("refuse un changement de catégorie pour une session complémentaire", async () => {
  const pmr = { ...feb, formations: { category: "tpmr", title: "PMR", price: 290 } };
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([pmr]).mockResolvedValue([feb]);
  catalogue("formation-pmr");
  fireEvent.click(await screen.findByRole("button", { name: /février/ }));
  fill(false);
  click("Envoyer ma demande");
  expect(await screen.findByRole("alert")).toHaveTextContent(/plus disponible/);
  expect(insert).not.toHaveBeenCalled();
});
