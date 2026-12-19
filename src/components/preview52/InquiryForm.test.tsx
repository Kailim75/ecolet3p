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

it("corrige une alerte en gardant son mois sans réservation implicite", () => {
  show({ type: "alert", project: selection.project, month: "2027-03" });
  click("Modifier mon choix");
  expect(screen.getByLabelText("Mois souhaité")).toHaveValue("2027-03");
  click("Vérifier ma demande");
  click("Corriger");
  click("Vérifier ma demande");
  click("Simuler ma demande");
  expect(screen.getByText(/mars 2027/)).toBeVisible();
  expect(screen.queryByText(/février/)).toBeNull();
  expect(fetchPublicSessions).not.toHaveBeenCalled();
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
