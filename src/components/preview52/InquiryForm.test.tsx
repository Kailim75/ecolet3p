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

it("simule une demande de dates en une étape avec le seul téléphone et efface le numéro", () => {
  show({ type: "alert", project: selection.project, month: "2027-03" });
  const phone = screen.getByRole("textbox", { name: /Téléphone/ });
  expect(screen.getAllByRole("textbox")).toHaveLength(1);
  expect(phone).toHaveAttribute("type", "tel");
  expect(phone).toHaveValue("");
  expect(screen.queryByLabelText(/Mois souhaité/)).not.toBeInTheDocument();
  expect(document.body).not.toHaveTextContent(/€|Pièces à préparer|frais CMA|Vérifier ma demande/);
  fireEvent.change(phone, { target: { value: "06 39 98 00 01" } });
  click("Recevoir les dates");
  expect(screen.getByRole("status")).toHaveTextContent(/Demande simulée/i);
  expect(document.body).toHaveTextContent(/mars 2027/i);
  expect(document.body).not.toHaveTextContent(/février|06 39 98 00 01/);
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(fetchPublicSessions).not.toHaveBeenCalled();
});

it("garde les préférences corrigées et accepte un indicatif international après une erreur", () => {
  show({ type: "alert", project: { kind: "initial", job: "taxi" }, month: "2027-03" });
  const phone = screen.getByLabelText(/Téléphone/);
  fireEvent.change(phone, { target: { value: "0612" } });
  click("Recevoir les dates");
  expect(screen.getByRole("alert")).toBeVisible();
  click("Modifier");
  expect(phone).toHaveValue("0612");
  fireEvent.change(screen.getByLabelText(/Mois souhaité/), { target: { value: "2027-04" } });
  fireEvent.change(screen.getByLabelText(/Rythme souhaité/), { target: { value: "day" } });
  fireEvent.change(screen.getByLabelText(/Secteur Taxi/i), { target: { value: "92" } });
  fireEvent.change(phone, { target: { value: "+33 6 39 98 00 01" } });
  click("Recevoir les dates");
  expect(screen.getByRole("status")).toHaveTextContent(/Demande simulée/i);
  expect(document.body).toHaveTextContent(/avril 2027/i);
  expect(document.body).toHaveTextContent(/journée/i);
  expect(document.body).toHaveTextContent(/92/);
  expect(document.body).not.toHaveTextContent(/mars 2027/i);
});

it("signale un mois passé et permet de le corriger sans ressaisir le téléphone", () => {
  show({ type: "alert", project: selection.project, month: "2027-03" });
  click("Modifier");
  const month = screen.getByLabelText(/Mois souhaité/);
  const phone = screen.getByLabelText(/Téléphone/);
  fireEvent.change(month, { target: { value: "2026-11" } });
  fireEvent.change(phone, { target: { value: "0639980001" } });
  click("Recevoir les dates");
  expect(screen.getByRole("alert")).toHaveTextContent(/mois/i);
  expect(phone).toHaveValue("0639980001");
  fireEvent.change(month, { target: { value: "2027-05" } });
  click("Recevoir les dates");
  expect(screen.getByRole("status")).toHaveTextContent(/Demande simulée/i);
  expect(document.body).toHaveTextContent(/mai 2027/i);
});

it("vérifie la même session pour un rappel et retire toute date annulée", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([]);
  show({ type: "callback", selection });
  click("Vérifier ma demande");
  click("Simuler ma demande");
  expect(await screen.findByText(/session choisie n’est plus disponible/)).toBeVisible();
  expect(fetchPublicSessions).toHaveBeenCalledWith({ id: "evening" });
  click("Demander un rappel général");
  expect(screen.queryByText(/février/)).toBeNull();
  expect(screen.queryByText(/990/)).toBeNull();
});

it("prévient avant un rappel après la clôture, même si la saisie précède midi", () => {
  vi.setSystemTime(new Date("2027-01-22T10:59Z"));
  show({ type: "callback", selection });
  expect(screen.getByText(/rappel intervient après/)).toBeVisible();
  click("Demander seulement un conseil");
  click("Vérifier ma demande");
  expect(screen.queryByText(/février/)).toBeNull();
  expect(screen.getByText(/Conseil sans inscription/)).toBeVisible();
});

it("limite le suivi à un conseil quand l’admissibilité est incertaine", () => {
  show({ type: "online", project: { kind: "bridge", job: "taxi", format: "online" } });
  fireEvent.change(screen.getByLabelText(/Avez-vous réussi/), { target: { value: "no" } });
  click("Vérifier ma demande");
  expect(screen.getByText(/Conseil sans inscription/)).toBeVisible();
  expect(screen.queryByText(/396/)).toBeNull();
});

it("la reprise en ligne rappelle la prestation et les frais sans nouveau tarif", () => {
  show({ type: "retry", exam: "practice", project: { job: "vtc", kind: "initial", format: "online" } });
  click("Vérifier ma demande");
  expect(screen.getByText(/Véhicule fourni au deuxième passage.*frais CMA/)).toBeVisible();
  expect(screen.queryByText(/596|990/)).toBeNull();
});

it("revalide la dernière place et empêche un double clic", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([{ ...selection.row, current_participants: 12 }]);
  show({ type: "place", selection });
  click("Vérifier ma demande");
  click("Simuler ma demande");
  expect(screen.getByRole("button", { name: /Vérification en cours/ })).toBeDisabled();
  expect(await screen.findByText(/session choisie n’est plus disponible/)).toBeVisible();
  expect(fetchPublicSessions).toHaveBeenCalledTimes(1);
});

it("permet une nouvelle vérification du même dossier après une erreur de chargement", async () => {
  vi.mocked(fetchPublicSessions).mockRejectedValueOnce(new Error()).mockResolvedValueOnce([selection.row]);
  show({ type: "place", selection });
  click("Vérifier ma demande");
  click("Simuler ma demande");
  expect(await screen.findByText(/vérification du planning a échoué/)).toBeVisible();
  click("Simuler ma demande");
  expect(await screen.findByText("Simulation terminée")).toBeVisible();
  expect(fetchPublicSessions).toHaveBeenCalledTimes(2);
});

it("conserve le créneau du rappel de la session lorsque le dossier est validé", async () => {
  vi.setSystemTime(new Date("2027-01-22T10:59Z"));
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([selection.row]);
  show({ type: "callback", selection });
  fireEvent.click(screen.getByRole("checkbox"));
  click("Vérifier ma demande");
  vi.setSystemTime(new Date("2027-01-22T11:00Z"));
  click("Simuler ma demande");
  expect(await screen.findByText("Simulation terminée")).toBeVisible();
  expect(screen.getByText(/8 au 19 février/)).toBeVisible();
});

it("préserve le secteur et le prénom sur correction du même dossier en ligne", () => {
  show({ type: "online", project: { kind: "bridge", job: "taxi", format: "online" } });
  fireEvent.change(screen.getByLabelText(/Avez-vous réussi/), { target: { value: "yes" } });
  fireEvent.change(screen.getByLabelText(/Secteur Taxi/), { target: { value: "75" } });
  fireEvent.change(screen.getByLabelText(/Prénom fictif/), { target: { value: "Lou" } });
  click("Vérifier ma demande");
  click("Corriger");
  expect(screen.getByLabelText(/Secteur Taxi/)).toHaveValue("75");
  expect(screen.getByLabelText(/Prénom fictif/)).toHaveValue("Lou");
  click("Vérifier ma demande");
  click("Simuler ma demande");
  expect(screen.queryByText(/Lou/)).toBeNull();
});
