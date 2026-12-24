import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { Inquiry, Selection } from "./types";
import InquiryForm from "./InquiryForm";
import { fetchPublicSessions } from "@/lib/publicSessions";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/lib/publicSessions", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/publicSessions")>()),
  fetchPublicSessions: vi.fn(),
}));

const selection: Selection = {
  project: { job: "vtc", kind: "initial", format: "night" },
  registered: false,
  row: {
    id: "evening",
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
function show(request: Inquiry) {
  render(<InquiryForm request={request} onDone={vi.fn()} onChangeChoice={vi.fn()} onRefresh={vi.fn()} />);
}
function click(name: string) {
  fireEvent.click(screen.getByRole("button", { name }));
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-19T13:00Z"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

const contact = {
  Nom: "Dupont",
  Prénom: "Camille",
  "Adresse e-mail": "camille.dupont@example.test",
  Téléphone: "0639980001",
};
const contactField = (name: keyof typeof contact) => screen.getByRole("textbox", { name });
const phone = () => contactField("Téléphone");
const number = contact.Téléphone;

function fillContact(values: Partial<typeof contact> = {}) {
  for (const name of Object.keys(contact) as (keyof typeof contact)[]) {
    fireEvent.change(contactField(name), { target: { value: values[name] ?? contact[name] } });
  }
}

function fillCallback(values: Partial<Pick<typeof contact, "Prénom" | "Téléphone">> = {}) {
  for (const name of ["Prénom", "Téléphone"] as const) {
    const field = contactField(name);
    expect(field).toBeRequired();
    fireEvent.change(field, { target: { value: values[name] ?? contact[name] } });
  }
}

const postalAddress = {
  "Adresse postale": "12 rue des Essais",
  "Code postal": "01230",
  Ville: "Ville fictive",
};
const cardLabel = "Numéro de carte professionnelle";
const cardNumber = "075AB000123";

function fillAddress() {
  for (const [name, value] of Object.entries(postalAddress)) {
    const field = screen.getByRole("textbox", { name });
    expect(field).toBeRequired();
    fireEvent.change(field, { target: { value } });
  }
}

function expectEmptyContact() {
  for (const name of Object.keys(contact) as (keyof typeof contact)[]) {
    const field = contactField(name);
    expect(field).toBeRequired();
    expect(field).toHaveValue("");
  }
  expect(phone()).toHaveAttribute("type", "tel");
  expect(contactField("Adresse e-mail")).toHaveAttribute("type", "email");
}

function expectConfirmation() {
  expect(screen.getByRole("status")).toHaveTextContent("Demande simulée");
  expect(screen.getByRole("button", { name: "Terminer" })).toBeVisible();
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  for (const value of [...Object.values(contact), ...Object.values(postalAddress), cardNumber]) {
    expect(document.body).not.toHaveTextContent(value);
  }
}

it("simule une demande de dates en une étape avec les quatre coordonnées obligatoires", () => {
  show({ type: "alert", project: selection.project, month: "2027-03" });
  expect(screen.queryByText(/Préparez votre/)).not.toBeInTheDocument();
  expectEmptyContact();
  expect(screen.getAllByRole("textbox")).toHaveLength(4);
  expect(screen.queryByLabelText(/Mois souhaité/)).not.toBeInTheDocument();
  expect(document.body).not.toHaveTextContent(/€|Pièces à préparer|frais CMA|Vérifier ma demande/);
  fillContact();
  click("Recevoir les dates");
  expectConfirmation();
  expect(document.body).toHaveTextContent(/mars 2027/i);
  expect(document.body).not.toHaveTextContent(/février/);
  expect(fetchPublicSessions).not.toHaveBeenCalled();
});

it.each(["Nom", "Prénom", "Adresse e-mail", "Téléphone"] as const)(
  "refuse l’alerte de dates si le champ %s est vide",
  (name) => {
    show({ type: "alert", project: selection.project, month: "2027-03" });
    fillContact({ [name]: "" });
    click("Recevoir les dates");
    expect(screen.getByRole("alert")).toBeVisible();
    expect(contactField(name)).toHaveFocus();
    expect(contactField(name)).toHaveAttribute("aria-invalid", "true");
    expect(screen.queryByRole("status")).not.toBeInTheDocument();
    fireEvent.change(contactField(name), { target: { value: contact[name] } });
    click("Recevoir les dates");
    expectConfirmation();
  },
);

it("garde les préférences corrigées et accepte un indicatif international après une erreur", () => {
  show({ type: "alert", project: { kind: "initial", job: "taxi" }, month: "2027-03" });
  fillContact({ Téléphone: "0612" });
  click("Recevoir les dates");
  expect(screen.getByRole("alert")).toBeVisible();
  click("Modifier");
  expect(phone()).toHaveValue("0612");
  expect(contactField("Adresse e-mail")).toHaveValue(contact["Adresse e-mail"]);
  fireEvent.change(screen.getByLabelText(/Mois souhaité/), { target: { value: "2027-04" } });
  fireEvent.change(screen.getByLabelText(/Rythme souhaité/), { target: { value: "day" } });
  fireEvent.change(screen.getByLabelText(/Secteur Taxi/i), { target: { value: "92" } });
  fireEvent.change(phone(), { target: { value: "+33 6 39 98 00 01" } });
  click("Recevoir les dates");
  expectConfirmation();
  expect(document.body).not.toHaveTextContent("+33 6 39 98 00 01");
  expect(document.body).toHaveTextContent(/avril 2027/i);
  expect(document.body).toHaveTextContent(/journée/i);
  expect(document.body).toHaveTextContent(/92/);
  expect(document.body).not.toHaveTextContent(/mars 2027/i);
});

it("signale un mois passé et permet de le corriger sans ressaisir les coordonnées", () => {
  show({ type: "alert", project: selection.project, month: "2027-03" });
  click("Modifier");
  const month = screen.getByLabelText(/Mois souhaité/);
  fireEvent.change(month, { target: { value: "2026-11" } });
  fillContact();
  click("Recevoir les dates");
  expect(screen.getByRole("alert")).toHaveTextContent(/mois/i);
  expect(phone()).toHaveValue(number);
  fireEvent.change(month, { target: { value: "2027-05" } });
  click("Recevoir les dates");
  expectConfirmation();
  expect(document.body).toHaveTextContent(/mai 2027/i);
});

it.each([
  ["Nom", "   "],
  ["Adresse e-mail", "camille.example.test"],
] as const)("vérifie toujours le champ %s pour les demandes de conseil", (name, value) => {
  show({ type: "advice" });
  fillContact({ [name]: value });
  click("Demander conseil");
  expect(contactField(name)).toHaveFocus();
  expect(screen.getByRole("alert")).toBeVisible();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

it.each([
  ["Prénom", "   "],
  ["Téléphone", "0612"],
] as const)("permet de corriger le champ %s avant un rappel sans créneau", (name, value) => {
  show({ type: "callback" });
  expect(screen.getAllByRole("textbox")).toHaveLength(2);
  expect(phone()).toHaveAttribute("type", "tel");
  expect(screen.queryByLabelText("Adresse e-mail")).toBeNull();
  expect(screen.queryByLabelText("Nom")).toBeNull();
  expect(screen.queryByLabelText(/Jour souhaité/)).not.toBeInTheDocument();
  expect(document.body).not.toHaveTextContent(/Vérifier ma demande|Simuler ma demande/);
  fillCallback({ [name]: value });
  click("Être rappelé");
  expect(screen.getByRole("alert")).toBeVisible();
  expect(contactField(name)).toHaveFocus();
  expect(contactField(name)).toHaveAttribute("aria-invalid", "true");
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  fireEvent.change(contactField(name), { target: { value: contact[name] } });
  click("Être rappelé");
  expectConfirmation();
  expect(document.body).not.toHaveTextContent(/décembre|10 h 00/);
  expect(fetchPublicSessions).not.toHaveBeenCalled();
});

it("vérifie la même session pour un rappel et retire toute date annulée", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([]);
  show({ type: "callback", selection });
  fillCallback();
  click("Être rappelé");
  expect(await screen.findByText(/session choisie n’est plus disponible/)).toBeVisible();
  expect(fetchPublicSessions).toHaveBeenCalledWith({ id: "evening" });
  click("Demander un rappel général");
  expect(document.body).not.toHaveTextContent(/février|990/);
  expect(phone()).toHaveValue(number);
  click("Demander conseil");
  expectConfirmation();
  expect(fetchPublicSessions).toHaveBeenCalledTimes(1);
});

it("prévient avant un rappel après la clôture, même si la saisie précède midi", () => {
  vi.setSystemTime(new Date("2027-01-22T10:59Z"));
  show({ type: "callback", selection });
  click("Choisir un créneau");
  expect(screen.getByText(/rappel intervient après/)).toBeVisible();
  fillCallback();
  click("Être rappelé");
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  click("Demander seulement un conseil");
  expect(document.body).not.toHaveTextContent(/février/);
  expect(document.body).toHaveTextContent(/Conseil sans inscription/);
  click("Demander conseil");
  expectConfirmation();
  expect(fetchPublicSessions).not.toHaveBeenCalled();
});

it("recontrôle la clôture à midi pour une demande de rappel sans horaire", () => {
  vi.setSystemTime(new Date("2027-01-22T10:59Z"));
  show({ type: "callback", selection });
  fillCallback();
  vi.setSystemTime(new Date("2027-01-22T11:00Z"));
  click("Être rappelé");
  expect(screen.getByRole("checkbox")).not.toBeChecked();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
  expect(fetchPublicSessions).not.toHaveBeenCalled();
});

it.each(["no", "unknown"])("limite le suivi à un conseil sans admissibilité confirmée (%s)", (value) => {
  show({ type: "online", project: { kind: "bridge", job: "taxi", format: "online" } });
  expectEmptyContact();
  fireEvent.change(screen.getByLabelText(/Avez-vous réussi/), { target: { value } });
  expect(document.body).toHaveTextContent(/Conseil sans inscription/);
  expect(document.body).not.toHaveTextContent(/396/);
  expect(screen.queryByRole("button", { name: "Préparer mon inscription" })).not.toBeInTheDocument();
  fillContact();
  click("Demander conseil");
  expectConfirmation();
});

it("la reprise en ligne rappelle la prestation et les frais sans nouveau tarif", () => {
  show({ type: "retry", exam: "practice", project: { job: "vtc", kind: "initial", format: "online" } });
  expectEmptyContact();
  expect(document.body).toHaveTextContent(/Véhicule fourni au deuxième passage.*frais CMA/);
  expect(document.body).not.toHaveTextContent(/596|990/);
  fillContact();
  click("Être rappelé");
  expectConfirmation();
});

it("revalide la dernière place et empêche un double envoi", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([{ ...selection.row, current_participants: 12 }]);
  show({ type: "place", selection });
  expect(screen.getByText("Préparez votre adresse postale.")).toBeVisible();
  expect(screen.queryByText(/carte professionnelle/i)).not.toBeInTheDocument();
  fillContact();
  fillAddress();
  const submit = screen.getByRole("button", { name: "Demander une place" });
  fireEvent.click(submit);
  expect(submit).toBeDisabled();
  fireEvent.submit(submit.closest("form")!);
  expect(await screen.findByText(/session choisie n’est plus disponible/)).toBeVisible();
  expect(fetchPublicSessions).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

it("ne remplace pas le tarif sélectionné par un nouveau tarif du planning", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([{ ...selection.row, price_override: 1100 }]);
  show({ type: "place", selection });
  expect(document.body).toHaveTextContent(/990/);
  fillContact();
  fillAddress();
  click("Demander une place");
  expect(await screen.findByText(/session choisie n’est plus disponible/)).toBeVisible();
  expect(screen.queryByRole("status")).not.toBeInTheDocument();
});

it("permet une nouvelle vérification du même dossier après une erreur de chargement", async () => {
  vi.mocked(fetchPublicSessions).mockRejectedValueOnce(new Error()).mockResolvedValueOnce([selection.row]);
  show({ type: "place", selection });
  expectEmptyContact();
  expect(document.body).not.toHaveTextContent(/Vérifier ma demande/);
  fillContact({ Téléphone: "0612" });
  fillAddress();
  click("Demander une place");
  expect(screen.getByRole("alert")).toBeVisible();
  expect(fetchPublicSessions).not.toHaveBeenCalled();
  fireEvent.change(phone(), { target: { value: number } });
  click("Demander une place");
  expect(await screen.findByText(/vérification du planning a échoué/)).toBeVisible();
  expect(phone()).toHaveValue(number);
  click("Demander une place");
  await screen.findByText("Demande simulée");
  expectConfirmation();
  expect(fetchPublicSessions).toHaveBeenCalledTimes(2);
  expect(fetchPublicSessions).toHaveBeenLastCalledWith({ id: "evening" });
});

it("conserve le créneau du rappel de la session lorsque le dossier est validé", async () => {
  vi.setSystemTime(new Date("2027-01-22T10:59Z"));
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([selection.row]);
  show({ type: "callback", selection });
  click("Choisir un créneau");
  fireEvent.change(screen.getByLabelText(/Jour souhaité/), { target: { value: "2027-01-26" } });
  fireEvent.change(screen.getByLabelText(/^Heure/), { target: { value: "15:30" } });
  fireEvent.click(screen.getByRole("checkbox"));
  fillCallback();
  vi.setSystemTime(new Date("2027-01-22T11:00Z"));
  click("Être rappelé");
  await screen.findByText("Demande simulée");
  expectConfirmation();
  expect(document.body).toHaveTextContent(/8 au 19 février/);
  expect(document.body).toHaveTextContent(/26 janvier/);
  expect(document.body).toHaveTextContent(/15(?: h |:)30/);
});

it("préserve le secteur et le téléphone lors d’une correction de passerelle en ligne", () => {
  show({ type: "online", project: { kind: "bridge", job: "taxi", format: "online" } });
  expectEmptyContact();
  fireEvent.change(screen.getByLabelText(/Avez-vous réussi/), { target: { value: "yes" } });
  fireEvent.change(screen.getByLabelText(/Secteur Taxi/), { target: { value: "75" } });
  fillContact({ Téléphone: "0612" });
  click("Préparer mon inscription");
  expect(screen.getByRole("alert")).toBeVisible();
  expect(screen.getByLabelText(/Secteur Taxi/)).toHaveValue("75");
  expect(phone()).toHaveValue("0612");
  fireEvent.change(phone(), { target: { value: number } });
  click("Préparer mon inscription");
  expectConfirmation();
  expect(document.body).toHaveTextContent("Paris · 75");
});

it("vérifie la date de location et garde les autres informations à la correction", () => {
  show({ type: "rental", project: { job: "taxi", kind: "rental" } });
  expectEmptyContact();
  const date = screen.getByLabelText(/Date de l.examen/);
  fireEvent.change(date, { target: { value: "2026-12-19" } });
  fireEvent.change(screen.getByLabelText(/Heure de convocation/), { target: { value: "13:45" } });
  fireEvent.change(screen.getByLabelText(/Centre d.examen/), { target: { value: "Centre fictif" } });
  fillContact();
  click("Demander la location");
  expect(screen.getByRole("alert")).toBeVisible();
  expect(phone()).toHaveValue(number);
  expect(screen.getByLabelText(/Centre d.examen/)).toHaveValue("Centre fictif");
  fireEvent.change(date, { target: { value: "2027-02-25" } });
  click("Demander la location");
  expectConfirmation();
  expect(document.body).toHaveTextContent(/25 février 2027 à 13:45 · Centre fictif/);
});

it("affiche tout de suite le jour et l’heure de la visite", () => {
  show({ type: "visit" });
  expectEmptyContact();
  fireEvent.change(screen.getByLabelText(/Jour souhaité/), { target: { value: "2026-12-22" } });
  fireEvent.change(screen.getByLabelText(/^Heure/), { target: { value: "14:00" } });
  fillContact();
  click("Demander une visite");
  expectConfirmation();
  expect(document.body).toHaveTextContent(/22 décembre/);
  expect(document.body).toHaveTextContent(/14(?: h |:)00/);
});

it.each([
  ["quote", "Demander un devis"],
  ["advice", "Demander conseil"],
  ["revision", "Demander un accès"],
] as const)("simule la demande %s avec les quatre champs obligatoires", (type, action) => {
  show({ type, project: { kind: "initial", job: "vtc", format: "online" } });
  expect(screen.getAllByRole("textbox")).toHaveLength(4);
  expectEmptyContact();
  fillContact();
  click(action);
  expectConfirmation();
  expect(fetchPublicSessions).not.toHaveBeenCalled();
});

it.each([
  ["Adresse postale", "   "],
  ["Code postal", ""],
  ["Code postal", "9212"],
  ["Code postal", "92A20"],
  ["Ville", "   "],
] as const)("valide %s avant de contrôler la disponibilité du cours (%s)", async (name, value) => {
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([selection.row]);
  show({ type: "place", selection });
  fillContact();
  fillAddress();
  const field = screen.getByRole("textbox", { name });
  fireEvent.change(field, { target: { value } });
  click("Demander une place");
  expect(screen.getByRole("alert")).toBeVisible();
  expect(field).toHaveFocus();
  expect(fetchPublicSessions).not.toHaveBeenCalled();
  expect(phone()).toHaveValue(number);
  fireEvent.change(field, { target: { value: postalAddress[name] } });
  click("Demander une place");
  await screen.findByText("Demande simulée");
  expectConfirmation();
});

it.each([
  { kind: "renew", job: "taxi" },
  { kind: "renew", job: "vtc" },
  { kind: "mobility", job: "taxi", sector: "75" },
] as const)("prévient avant la saisie des huit coordonnées pour $kind $job", (project) => {
  show({ type: "place", selection: { ...selection, project } });
  expect(screen.getAllByRole("textbox")).toHaveLength(8);
  expect(screen.getByRole("group", { name: /Préparez votre carte professionnelle et votre adresse postale/ }))
    .toContainElement(contactField("Nom"));
});

it("exige le numéro de carte pour une FCO et conserve ses zéros initiaux", async () => {
  const row = { ...selection.row, formations: { title: "FCO Taxi", category: "continue-taxi", price: 239 } };
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([row]);
  show({ type: "place", selection: { ...selection, row, project: { kind: "renew", job: "taxi" } } });
  fillContact();
  fillAddress();
  const card = screen.getByRole("textbox", { name: cardLabel });
  expect(card).toBeRequired();
  fireEvent.change(card, { target: { value: "   " } });
  click("Demander une place");
  expect(screen.getByRole("alert")).toBeVisible();
  expect(card).toHaveFocus();
  expect(fetchPublicSessions).not.toHaveBeenCalled();
  fireEvent.change(card, { target: { value: cardNumber } });
  expect(card).toHaveValue(cardNumber);
  click("Demander une place");
  await screen.findByText("Demande simulée");
  expectConfirmation();
});

it.each([
  { kind: "bridge", job: "taxi" },
  { kind: "renew", job: "vmdtr" },
] as const)("garde les quatre coordonnées pour $kind $job", (project) => {
  show({ type: "place", selection: { ...selection, project } });
  expect(screen.queryByText(/Préparez votre/)).not.toBeInTheDocument();
  expectEmptyContact();
  expect(screen.getAllByRole("textbox")).toHaveLength(4);
});
