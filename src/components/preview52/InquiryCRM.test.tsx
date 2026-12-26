import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Database } from "@/integrations/supabase/types";
import { fetchPublicSessions } from "@/lib/publicSessions";
import type { Inquiry, Selection } from "./types";
import InquiryForm, { leadMode } from "./InquiryForm";

type Registration = Database["public"]["Tables"]["pre_registrations"]["Insert"];
type Response = { error: null | { code: string; message: string } };
const { from, insert, conversion } = vi.hoisted(() => {
  const insert = vi.fn<(row: Registration) => Promise<Response>>();
  return { from: vi.fn(() => ({ insert })), insert, conversion: vi.fn() };
});

vi.mock("@/integrations/supabase/client", () => ({ supabase: { from } }));
vi.mock("@/lib/trackConversion", () => ({ trackLeadConversion: conversion }));
vi.mock("@/lib/publicSessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/publicSessions")>()),
  fetchPublicSessions: vi.fn(),
}));

const selection: Selection = {
  project: { job: "vtc", kind: "initial", format: "night" },
  registered: false,
  row: {
    id: "50000000-0000-4000-8000-000000000001",
    start_date: "2027-02-08",
    end_date: "2027-02-19",
    start_time: "18:00",
    end_time: "21:30",
    web_mode: null,
    web_schedule: null,
    max_participants: 12,
    current_participants: 1,
    web_title: null,
    price_override: null,
    location: "Montrouge",
    formations: { title: "VTC", category: "vtc", price: 990 },
  },
};

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-20T13:00Z"));
  vi.stubEnv("VITE_CRM_LEADS_MODE", "test");
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Aucun appel réseau attendu")));
  insert.mockResolvedValue({ error: null });
  vi.mocked(fetchPublicSessions).mockResolvedValue([selection.row]);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const numbers = ["Un", "Deux", "Trois", "Quatre", "Cinq", "Six", "Sept", "Huit", "Neuf", "Dix"];
function show(request: Inquiry, index = 0) {
  render(<InquiryForm request={request} onDone={vi.fn()} onChangeChoice={vi.fn()} onRefresh={vi.fn()} />);
  const contact = {
    first_name: "Essai " + numbers[index],
    last_name: "DémoCampus",
    email: `t3p-v52-20261220-${String(index + 1).padStart(2, "0")}@example.com`,
    phone: "063998004" + index,
  };
  for (const [name, value] of Object.entries({
    Nom: contact.last_name,
    Prénom: contact.first_name,
    "Adresse e-mail": contact.email,
    Téléphone: contact.phone,
  })) {
    if (value) fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
  }
  return contact;
}

function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

function change(label: RegExp, value: string) {
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
}

const address = { "Adresse postale": "12 rue des Essais", "Code postal": "01230", Ville: "Ville fictive" };
const cardLabel = "Numéro de carte professionnelle";

it("garde la carte professionnelle visible quand le clavier réduit la fenêtre", async () => {
  const viewport = Object.assign(new EventTarget(), { height: 844, offsetTop: 0, scale: 1 });
  vi.stubGlobal("visualViewport", viewport);
  const row = { ...selection.row, formations: { title: "Taxi", category: "continue-taxi", price: 250 } };
  const request: Inquiry = {
    type: "place",
    selection: { ...selection, row, project: { kind: "renew", job: "taxi" } },
  };
  const { container, unmount } = render(
    <div className="v52-dialog"><div className="v52-scroll">
      <InquiryForm request={request} onDone={vi.fn()} onChangeChoice={vi.fn()} onRefresh={vi.fn()} />
    </div></div>,
  );
  const panel = container.querySelector<HTMLElement>(".v52-scroll")!;
  const card = screen.getByRole("textbox", { name: cardLabel });
  const rect = panel.getBoundingClientRect();
  vi.spyOn(panel, "getBoundingClientRect").mockImplementation(() => ({ ...rect, top: 60, bottom: viewport.height - 10 }));
  vi.spyOn(card, "getBoundingClientRect").mockImplementation(() => ({ ...rect, top: 680 - panel.scrollTop, bottom: 724 - panel.scrollTop }));
  card.focus();
  viewport.height = 420;
  viewport.dispatchEvent(new Event("resize"));
  await new Promise<number>((resolve) => requestAnimationFrame(resolve));
  expect(document.activeElement).toBe(card);
  expect(card.getBoundingClientRect().top).toBeGreaterThanOrEqual(panel.getBoundingClientRect().top);
  expect(card.getBoundingClientRect().bottom).toBeLessThanOrEqual(panel.getBoundingClientRect().bottom);
  expect(insert).not.toHaveBeenCalled();
  unmount();
});
const cardNumber = "075AB000123";

function fillRegistration(withCard = false) {
  const values = withCard ? { ...address, [cardLabel]: cardNumber } : address;
  for (const [name, value] of Object.entries(values)) {
    const field = screen.getByRole("textbox", { name });
    expect(field).toBeRequired();
    fireEvent.change(field, { target: { value } });
  }
  if (!withCard) expect(screen.queryByRole("textbox", { name: cardLabel })).not.toBeInTheDocument();
}

function checkRegistration(withCard: boolean) {
  expect(insert).toHaveBeenCalledTimes(1);
  const { formation_title, formation_duration, message } = insert.mock.calls[0][0];
  expect(message.split("\n").slice(0, 2)).toEqual([
    formation_duration, "ESSAI V5.2 · Données fictives · Aucune relance",
  ]);
  for (const value of [...Object.values(address), cardNumber]) {
    expect(document.body).not.toHaveTextContent(value);
    expect(formation_title).not.toContain(value);
    expect(formation_duration).not.toContain(value);
    if (withCard || value !== cardNumber) expect(message).toContain(value);
  }
  const dossier = [
    "Dossier École T3P · v1",
    "Adresse postale : 12 rue des Essais",
    "Code postal : 01230",
    "Ville : Ville fictive",
    ...(withCard ? ["Numéro de carte professionnelle : 075AB000123"] : []),
  ];
  expect(message.split("\n").slice(-dossier.length)).toEqual(dossier);
  if (!withCard) expect(message).not.toMatch(/carte pro|075AB000123/i);
  expect(conversion).not.toHaveBeenCalled();
  expect(fetch).not.toHaveBeenCalled();
}

const journeys: {
  request: Inquiry;
  action: string;
  prepare?: () => void;
  context: RegExp[];
}[] = [
  {
    request: { type: "place", selection },
    action: "Demander une place",
    prepare: () => fillRegistration(),
    context: [/place/i, /VTC/i, /février|2027-02/i, /soir|18:00/i],
  },
  {
    request: { type: "alert", project: { kind: "initial", job: "taxi" }, month: "2027-03" },
    action: "Recevoir les dates",
    prepare() {
      click("Modifier");
      change(/Mois souhaité/, "2027-04");
      change(/Rythme souhaité/, "day");
      change(/Secteur Taxi/i, "92");
    },
    context: [/dates/i, /taxi/i, /avril|2027-04/i, /journée/i, /92/],
  },
  {
    request: { type: "callback" },
    action: "Être rappelé",
    prepare() {
      click("Choisir un créneau");
      change(/Jour souhaité/, "2026-12-23");
      change(/^Heure/, "15:30");
    },
    context: [/rappel/i, /23 décembre|2026-12-23/i, /15:30/],
  },
  {
    request: { type: "visit" },
    action: "Demander une visite",
    prepare() {
      change(/Jour souhaité/, "2026-12-22");
      change(/^Heure/, "14:00");
    },
    context: [/visite/i, /22 décembre|2026-12-22/i, /14:00/],
  },
  {
    request: { type: "advice", project: { kind: "initial", job: "vmdtr" } },
    action: "Demander conseil",
    context: [/conseil/i, /moto.taxi|vmdtr/i],
  },
  {
    request: { type: "quote", project: { kind: "initial", job: "vtc", format: "online" } },
    action: "Demander un devis",
    context: [/devis/i, /vtc/i, /en ligne/i],
  },
  {
    request: { type: "retry", exam: "practice", project: { kind: "initial", job: "vtc", format: "online" } },
    action: "Être rappelé",
    context: [/passage|reprise/i, /pratique/i, /vtc/i],
  },
  {
    request: { type: "online", project: { kind: "bridge", job: "taxi", format: "online" } },
    action: "Préparer mon inscription",
    prepare() {
      change(/Avez-vous réussi/, "yes");
      change(/Secteur Taxi/, "75");
    },
    context: [/passerelle/i, /taxi/i, /en ligne/i, /75/],
  },
  {
    request: { type: "rental", project: { kind: "rental", job: "taxi" } },
    action: "Demander la location",
    prepare() {
      change(/Date de l.examen/, "2027-02-25");
      change(/Heure de convocation/, "13:45");
      change(/Centre d.examen/, "Centre fictif");
    },
    context: [/location|louer/i, /taxi/i, /25 février|2027-02-25/i, /13:45/, /Centre fictif/],
  },
  { request: { type: "revision" }, action: "Demander un accès", context: [/révis/i] },
];

it.each(journeys.map((journey, index) => ({ ...journey, index })))(
  "transmet au CRM les coordonnées et le contexte de $request.type sans conversion publicitaire",
  async ({ request, action, prepare, context, index }) => {
    const contact = show(request, index);
    prepare?.();
    click(action);
    expect(await screen.findByRole("status")).toHaveTextContent(/Demande enregistrée/);
    expect(from).toHaveBeenCalledWith("pre_registrations");
    expect(insert).toHaveBeenCalledTimes(1);
    const row = insert.mock.calls[0][0];
    expect(row).toMatchObject({
      ...contact,
      id: expect.stringMatching(/^[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i),
      session_id: request.type === "place" ? selection.row.id : null,
      formation_title: expect.stringMatching(/\S/),
      formation_duration: expect.stringMatching(/\S/),
      message: expect.stringMatching(/ESSAI/),
    });
    expect(row.formation_title).toBe(
      [
        "VTC",
        "TAXI",
        "Rappel général",
        "École T3P · Montrouge",
        "VMDTR",
        "VTC",
        "VTC",
        "TAXI",
        "Location candidat libre Taxi",
        "Révisions sur T3P Campus",
      ][index],
    );
    const details = [row.formation_title, row.formation_duration, row.message].join(" ");
    for (const pattern of context) expect(details).toMatch(pattern);
    if (request.type === "place") {
      expect(fetchPublicSessions).toHaveBeenCalledWith({ id: selection.row.id });
      checkRegistration(false);
    } else {
      expect(row.message).not.toMatch(/adresse postale|carte pro/i);
    }
    expect(conversion).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  },
);

it("garde les coordonnées après un refus du CRM et permet de réessayer", async () => {
  insert.mockResolvedValueOnce({ error: { code: "42501", message: "Détail technique interne" } });
  const contact = show({ type: "callback" });
  click("Être rappelé");
  expect(await screen.findByRole("alert")).not.toHaveTextContent(/Détail technique interne/);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Prénom" })).toHaveValue(contact.first_name);
  expect(screen.getByRole("textbox", { name: "Téléphone" })).toHaveValue(contact.phone);
  expect(conversion).not.toHaveBeenCalled();
  click("Être rappelé");
  expect(await screen.findByRole("status")).toHaveTextContent(/Demande enregistrée/);
  expect(insert).toHaveBeenCalledTimes(2);
  expect(insert.mock.calls[1][0]).toEqual(insert.mock.calls[0][0]);
  expect(conversion).not.toHaveBeenCalled();
});

it("ne confirme pas l’alerte de dates si la connexion échoue", async () => {
  insert.mockRejectedValueOnce(new Error("Erreur réseau"));
  show({ type: "alert", project: selection.project, month: "2027-03" });
  click("Recevoir les dates");
  expect(await screen.findByRole("alert")).toBeVisible();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Recevoir les dates" })).toBeEnabled();
  expect(conversion).not.toHaveBeenCalled();
});

it.each([
  { request: { type: "callback" }, action: "Être rappelé" },
  { request: { type: "alert", project: selection.project, month: "2027-03" }, action: "Recevoir les dates" },
] as const)(
  "empêche le double envoi pour $request.type et attend la réponse avant de confirmer",
  async ({ request, action }) => {
    let finish!: (value: Response) => void;
    insert.mockReturnValueOnce(
      new Promise((resolve) => {
        finish = resolve;
      }),
    );
    show(request);
    const button = screen.getByRole("button", { name: action });
    fireEvent.click(button);
    expect(button).toBeDisabled();
    fireEvent.submit(button.closest("form")!);
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    finish({ error: null });
    expect(await screen.findByRole("status")).toHaveTextContent(/Demande enregistrée/);
    expect(insert).toHaveBeenCalledTimes(1);
    expect(conversion).not.toHaveBeenCalled();
  },
);

it("bloque une demande invalide avant l’envoi", () => {
  show({ type: "advice" });
  fireEvent.change(screen.getByRole("textbox", { name: "Téléphone" }), { target: { value: "0612" } });
  click("Demander conseil");
  expect(screen.getByRole("alert")).toBeVisible();
  expect(insert).not.toHaveBeenCalled();
  expect(conversion).not.toHaveBeenCalled();
});

it("transmet le total du soir et la déclaration CMA attendue pour janvier", async () => {
  const row = { ...selection.row, source_id: null, start_date: "2027-01-11", end_date: "2027-01-22",
    start_time: "18:00:00", end_time: "21:30:00", location: "3 rue Corneille, 92120 Montrouge" };
  vi.mocked(fetchPublicSessions).mockResolvedValue([row]);
  show({ type: "place", selection: { ...selection, registered: true, row } });
  fillRegistration();
  click("Demander une place");
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  const sent = insert.mock.calls[0][0];
  expect(sent.session_id).toBe(row.id);
  expect(sent.message?.split("\n")).toEqual(expect.arrayContaining([
    "Durée de formation 41 h au total", "Dossier CMA déclaré validé par le candidat", expect.stringMatching(/^Prix affiché 990\s€$/),
  ]));
});

it("distingue le rappel PMR d’une demande de place à 290 € pour 14 h", async () => {
  const title = "Formation Accessibilité PMR";
  show({ type: "catalogue", title });
  expect(screen.getByText("Une demande de rappel ne réserve pas de place.")).toBeVisible();
  expect(screen.queryByText("L’école confirme votre place après vérification.")).toBeNull();
  cleanup();
  const row = { ...selection.row, start_date: "2027-02-15", end_date: "2027-02-16",
    start_time: "09:30:00", end_time: "17:30:00", web_duration_hours: 14,
    formations: { title, category: "tpmr", price: 290 } };
  vi.mocked(fetchPublicSessions).mockResolvedValue([row]);
  show({ type: "catalogue", title, row });
  click("Envoyer ma demande");
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  const sent = insert.mock.calls[0][0];
  expect(sent.session_id).toBe(row.id);
  expect(sent.message).toMatch(/Prix affiché 290\s€/);
  expect(sent.message).toContain("Durée de formation 14 h");
});

it("ne transmet aucune demande de place pour une session devenue complète", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([{ ...selection.row, current_participants: 12 }]);
  show({ type: "place", selection });
  fillRegistration();
  click("Demander une place");
  expect(await screen.findByText(/session choisie n’est plus disponible/)).toBeVisible();
  expect(insert).not.toHaveBeenCalled();
  expect(conversion).not.toHaveBeenCalled();
});

it("refuse une adresse hors du domaine fictif en mode test", async () => {
  show({ type: "advice" });
  fireEvent.change(screen.getByRole("textbox", { name: "Adresse e-mail" }), {
    target: { value: "non-autorise@example.org" },
  });
  click("Demander conseil");
  expect(await screen.findByRole("alert")).toHaveTextContent(/@example\.com/);
  expect(insert).not.toHaveBeenCalled();
  expect(conversion).not.toHaveBeenCalled();
});

it("refuse un numéro hors de la plage fictive pour un rappel en mode test", async () => {
  show({ type: "callback" });
  change(/^Téléphone$/, "0100000000");
  click("Être rappelé");
  expect(await screen.findByRole("alert")).toHaveTextContent(/numéro fictif/);
  expect(insert).not.toHaveBeenCalled();
  expect(conversion).not.toHaveBeenCalled();
});

it("signale un doublon après une réponse perdue sans confirmer à tort l’enregistrement", async () => {
  insert
    .mockRejectedValueOnce(new Error("Réponse perdue"))
    .mockResolvedValueOnce({ error: { code: "23505", message: "Duplicate key" } });
  show({ type: "callback" });
  click("Être rappelé");
  expect(await screen.findByRole("alert")).toHaveTextContent(/non confirmé/i);
  click("Être rappelé");
  expect(await screen.findByText(/déjà enregistrée/i)).toBeVisible();
  expect(insert).toHaveBeenCalledTimes(2);
  expect(insert.mock.calls[1][0].id).toBe(insert.mock.calls[0][0].id);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(conversion).not.toHaveBeenCalled();
});

it("reste en simulation sur un domaine de prévisualisation même pour un build de production", () => {
  vi.stubEnv("VITE_CRM_LEADS_MODE", "live");
  vi.stubEnv("PROD", true);
  show({ type: "callback" });
  click("Être rappelé");
  expect(screen.getByRole("status")).toHaveTextContent("Demande simulée");
  expect(from).not.toHaveBeenCalled();
  expect(conversion).not.toHaveBeenCalled();
});

it("transmet une demande de conseil lorsque l’écrit de passerelle n’est pas confirmé", async () => {
  show({ type: "online", project: { kind: "bridge", job: "taxi", format: "online" } });
  change(/Avez-vous réussi/, "unknown");
  click("Demander conseil");
  expect(await screen.findByRole("status")).toHaveTextContent(/Demande enregistrée/);
  expect(insert).toHaveBeenCalledTimes(1);
  expect(insert.mock.calls[0][0]).toMatchObject({
    formation_duration: expect.stringMatching(/conseil/i),
    message: expect.stringMatching(/sans inscription/i),
    session_id: null,
  });
  expect(conversion).not.toHaveBeenCalled();
});

it("autorise les essais sur la copie isolée uniquement, jamais sur une base manquante ou inconnue", () => {
  vi.stubEnv("MODE", "development");
  vi.stubEnv("VITE_SUPABASE_URL", "");
  expect(leadMode()).toBe("simulate");
  vi.stubEnv("VITE_SUPABASE_URL", "https://example.com");
  expect(leadMode()).toBe("simulate");
  vi.stubEnv("VITE_SUPABASE_URL", "https://c--ef4e2971-e3f4-4cd2-aaa5-a2ab95df5585-prod.lovable.cloud/");
  vi.stubEnv("VITE_SUPABASE_PROJECT_ID", "other");
  expect(leadMode()).toBe("simulate");
  vi.stubEnv("VITE_SUPABASE_PROJECT_ID", "sqnraqojjyfupblfggub");
  expect(leadMode()).toBe("test");
  vi.stubEnv("VITE_SUPABASE_URL", "https://sqnraqojjyfupblfggub.supabase.co");
  expect(leadMode()).toBe("test");
});

it.each([
  ["taxi", { kind: "initial", job: "taxi" }, false],
  ["vmdtr", { kind: "initial", job: "vmdtr" }, false],
  ["continue-taxi", { kind: "renew", job: "taxi" }, true],
  ["continue-vtc", { kind: "renew", job: "vtc" }, true],
  ["continue-vmdtr", { kind: "renew", job: "vmdtr" }, true],
  ["mobilite-taxi", { kind: "mobility", job: "taxi", sector: "75" }, true],
  ["mobilite-taxi", { kind: "mobility", job: "taxi", sector: "92" }, true],
] as const)(
  "enregistre l’adresse et seulement la carte requise pour %s %j",
  async (category, project, card) => {
    const title = project.kind === "mobility" ? "Mobilité Taxi " + project.sector : category;
    const price = category === "continue-vtc" ? 170 : category.startsWith("continue-") ? 250 : category === "mobilite-taxi" ? 440 : 990;
    const row = { ...selection.row, formations: { title, category, price } };
    vi.mocked(fetchPublicSessions).mockResolvedValueOnce([row]);
    const contact = show({ type: "place", selection: { ...selection, row, project } });
    fillRegistration(card);
    click("Demander une place");
    expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
    checkRegistration(card);
    expect(insert.mock.calls[0][0]).toMatchObject({ ...contact, session_id: row.id });
  },
);

it("conserve l’adresse seule en préinscription initiale en ligne", async () => {
  show({ type: "online", project: { kind: "initial", job: "vtc", format: "online" } });
  fillRegistration();
  click("Préparer mon inscription");
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  checkRegistration(false);
  expect(insert.mock.calls[0][0].session_id).toBeNull();
});

it("ne transmet ni adresse ni carte si la FCO indisponible devient une demande de conseil", async () => {
  const row = { ...selection.row, formations: { title: "FCO VTC", category: "continue-vtc", price: 170 } };
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([]);
  const contact = show({
    type: "place",
    selection: { ...selection, row, project: { kind: "renew", job: "vtc" } },
  });
  fillRegistration(true);
  click("Demander une place");
  await screen.findByText(/session choisie n’est plus disponible/);
  expect(insert).not.toHaveBeenCalled();
  click("Demander un rappel général");
  expect(screen.getAllByRole("textbox")).toHaveLength(4);
  click("Demander conseil");
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(insert).toHaveBeenCalledTimes(1);
  const request = insert.mock.calls[0][0];
  expect(request).toMatchObject({ ...contact, session_id: null });
  for (const value of [...Object.values(address), cardNumber])
    expect(JSON.stringify(request)).not.toContain(value);
});
