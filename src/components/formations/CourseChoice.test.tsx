import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { HelmetProvider } from "react-helmet-async";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";
import InitialFormation from "./InitialFormation";

const insert = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }) } }));
const schedule = vi.hoisted(() => ({ status: "ready", rows: [] as PublicSession[], onRetry: vi.fn() }));
vi.mock("@/hooks/usePublicSchedule", () => ({ usePublicSchedule: () => schedule }));
vi.mock("@/lib/publicSessions", async (original) => ({
  ...(await original<typeof import("@/lib/publicSessions")>()), fetchPublicSessions: vi.fn(),
}));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-25T10:00:00Z"));
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Réseau interdit")));
  vi.stubEnv("VITE_CRM_LEADS_MODE", "simulate");
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const day: PublicSession = {
  id: "day", start_date: "2027-02-08", end_date: null, start_time: "09:30", end_time: "17:30",
  web_mode: null, web_schedule: null, web_title: null, price_override: null,
  max_participants: 4, current_participants: 1, location: "Montrouge",
  formations: { title: "Formation VTC", category: "vtc", price: 990 },
};
const night = { ...day, id: "night", start_date: "2027-02-15", start_time: "18:00", end_time: "21:30" };
const taxi = { ...day, id: "taxi", formations: { title: "Formation Taxi", category: "taxi", price: 990 } };

// Le formulaire est importé à la demande au premier clic.
const openedDialog = () => screen.findByRole("dialog", {}, { timeout: 5000 });

function open(job: "taxi" | "vtc", search: string, rows: PublicSession[]) {
  schedule.rows = rows;
  vi.mocked(fetchPublicSessions).mockResolvedValue(rows);
  const url = "/formations/" + job + search + "&utm_source=guide#sessions";
  render(<HelmetProvider><MemoryRouter initialEntries={[url]}><InitialFormation job={job} /></MemoryRouter></HelmetProvider>);
  return within(document.getElementById("sessions")!);
}

it.each([
  ["soiree", "soirée", "journee", "journée", day, "Le soir"],
  ["journee", "journée", "soiree", "soirée", night, "En journée"],
] as const)("n’échange pas le rythme %s contre la seule date disponible", async (requested, label, other, alternative, row, summary) => {
  const panel = open("vtc", "?rythme=" + requested, [row]);
  expect(panel.getByText("Aucune session en " + label + " pour le moment.")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Demander une place" })).toBeNull();
  expect(panel.getByRole("link", { name: "Voir les dates en " + alternative }))
    .toHaveAttribute("href", "/formations/vtc?rythme=" + other + "&utm_source=guide#sessions");
  fireEvent.click(panel.getByRole("button", { name: "Recevoir les prochaines dates" }));
  expect(await openedDialog()).toHaveTextContent(summary);
});

it("propose l’alerte et un choix explicite quand le soir est complet malgré une place le jour", async () => {
  const panel = open("vtc", "?rythme=soiree", [day, { ...night, current_participants: night.max_participants }]);
  expect(panel.getByText("Sessions en soirée complètes")).toBeVisible();
  expect(screen.queryByRole("button", { name: "Demander une place" })).toBeNull();
  expect(panel.getByRole("link", { name: "Voir les dates en journée" })).toBeVisible();
  fireEvent.click(panel.getByRole("button", { name: "Recevoir les prochaines dates" }));
  expect(await openedDialog()).toHaveTextContent("Le soir");
});

it("garde la préférence soirée quand on modifie la date", async () => {
  const panel = open("vtc", "?rythme=soiree", [day, night]);
  fireEvent.click(panel.getByRole("button", { name: "Demander une place" }));
  const dialog = within(await openedDialog());
  fireEvent.click(dialog.getByRole("button", { name: "Modifier" }));
  expect(await dialog.findByRole("button", { name: /18:00/ })).toBeVisible();
  expect(dialog.queryByRole("button", { name: /09:30/ })).toBeNull();
});

it("reprend le secteur Taxi 92 de la première carte et conserve la correction lors d’un changement de date", async () => {
  const panel = open("taxi", "?departement=92", [taxi]);
  fireEvent.click(panel.getByRole("button", { name: "Demander une place" }));
  const dialog = within(await openedDialog());
  const sector = () => dialog.getByRole("combobox", { name: /Secteur Taxi à préparer/ });
  expect(sector()).toHaveValue("92");
  expect(sector()).toHaveAccessibleDescription(/différent de votre domicile/);
  fireEvent.change(sector(), { target: { value: "75" } });
  fireEvent.click(dialog.getByRole("button", { name: "Modifier" }));
  fireEvent.click(await dialog.findByRole("button", { name: /09:30/ }));
  expect(sector()).toHaveValue("75");
});

it("transmet le rythme et le secteur choisis à l’alerte, sans date de substitution", async () => {
  vi.stubEnv("VITE_CRM_LEADS_MODE", "test");
  insert.mockResolvedValue({ error: null });
  const panel = open("taxi", "?departement=92&rythme=soiree", [taxi]);
  fireEvent.click(panel.getByRole("button", { name: "Recevoir les prochaines dates" }));
  const dialog = within(await openedDialog());
  fireEvent.click(dialog.getByRole("button", { name: "Modifier" }));
  expect(dialog.getByRole("combobox", { name: /Secteur Taxi à préparer/ })).toHaveValue("92");
  expect(dialog.getByRole("combobox", { name: /Rythme souhaité/ })).toHaveValue("night");
  for (const [name, value] of Object.entries({
    Nom: "Essai", Prénom: "Camille", "Adresse e-mail": "test@example.com", Téléphone: "0639980012",
  })) fireEvent.change(dialog.getByRole("textbox", { name }), { target: { value } });
  fireEvent.click(dialog.getByRole("button", { name: "Recevoir les dates" }));
  expect(await dialog.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(insert).toHaveBeenCalledOnce();
  expect(insert.mock.calls[0][0]).toMatchObject({
    session_id: null, formation_title: "TAXI", formation_duration: expect.stringContaining("Le soir"),
    message: expect.stringContaining("Secteur Taxi 92"),
  });
});
