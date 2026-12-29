import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { PublicSession } from "@/lib/publicSessions";
import Calendar from "./Calendar";

function session(category: string, start: string, extras: Partial<PublicSession> = {}): PublicSession {
  return {
    id: category + start, start_date: start, end_date: null,
    start_time: "09:30", end_time: "16:30", location: "Montrouge",
    current_participants: 1, max_participants: 15,
    web_title: null, web_mode: "sur_place", web_schedule: null, price_override: null,
    formations: { category, title: category, price: category === "mobilite-taxi" ? 440 : 990 },
    ...extras,
  };
}

function show(rows: PublicSession[]) {
  const handlers = { onAlert: vi.fn(), onSelect: vi.fn(), onCallback: vi.fn() };
  render(<Calendar {...handlers} compact overview status="ready" rows={rows}
    project={{ kind: "initial", job: "vtc" }} overviewFilter={{}}
    onOverviewFilter={vi.fn()} onFilter={vi.fn()} onRetry={vi.fn()} />);
  return handlers;
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-26T10:00:00Z"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("montre la première date ouverte par métier et conserve les autres horaires et dossiers CMA", () => {
  const taxi = session("taxi", "2027-02-01");
  const later = session("taxi", "2027-02-02", { start_time: "18:00", end_time: "21:30" });
  const vtc = session("vtc", "2027-02-08", { price_override: 845 });
  const closed = session("vtc", "2027-01-11");
  const { onSelect, onCallback } = show([
    later, vtc, closed, taxi, vtc, session("vmdtr", "2027-02-12"),
    session("taxi", "2027-01-29", { current_participants: 15 }),
  ]);
  const group = within(screen.getByRole("group", { name: "Formation initiale" }));
  expect(group.getByText(/Taxi · Journée · 1 février/)).toBeVisible();
  expect(group.getByText(/Moto-taxi · Journée · 12 février/)).toBeVisible();
  expect(group.getByText("845 €")).toBeVisible();
  expect(group.getByText(/Taxi · Soir · 2 février/)).not.toBeVisible();
  fireEvent.click(group.getByRole("button", { name: /(?:Être rappelé|Rappel) · 8 février/ }));
  expect(onCallback).toHaveBeenCalledWith({ kind: "initial", job: "vtc", format: "day" }, vtc, false);
  fireEvent.click(group.getByText("Voir les 2 autres sessions"));
  expect(group.getByText(/29 janvier/)).toBeVisible();
  fireEvent.click(group.getByRole("button", { name: /Demander une place · Soir · 2 février/ }));
  expect(onSelect).toHaveBeenCalledWith({ kind: "initial", job: "taxi", format: "night" }, later, false);
  fireEvent.click(group.getByText("Déjà inscrit à l’écrit"));
  fireEvent.click(group.getByRole("button", { name: /11 janvier · Journée · Déjà inscrit/ }));
  expect(onSelect).toHaveBeenLastCalledWith({ kind: "initial", job: "vtc", format: "day" }, closed, true);
});

it("distingue les deux zones de mobilité même quand deux dates de Paris précèdent le 92", () => {
  const paris = { web_title: "Mobilité Taxi 75" };
  const hauts = session("mobilite-taxi", "2027-02-10", { web_title: "Mobilité Taxi 92" });
  const { onSelect } = show([
    session("mobilite-taxi", "2027-01-18", paris),
    session("mobilite-taxi", "2027-01-25", paris), hauts,
  ]);
  const group = within(screen.getByRole("group", { name: "Mobilité Taxi" }));
  expect(group.getByText(/Paris · 75 · 18 janvier/)).toBeVisible();
  expect(group.getByText(/Paris · 75 · 25 janvier/)).not.toBeVisible();
  expect(group.getByText(/Hauts-de-Seine · 92 · 10 février/)).toBeVisible();
  fireEvent.click(group.getByRole("button", { name: /Demander une place · Mobilité 92/ }));
  expect(onSelect).toHaveBeenCalledWith({ kind: "mobility", job: "taxi", sector: "92" }, hauts, false);
});

it("filtre sur le mois de début et demande exactement le créneau consulté", () => {
  const jan = session("continue-taxi", "2027-01-21", { end_date: "2027-01-22", price_override: 250 });
  const feb = session("continue-taxi", "2027-02-18", { end_date: "2027-02-19", price_override: 250 });
  const { onSelect } = show([jan, feb]);
  const filter = screen.getByRole("combobox", { name: "Mois de début" });
  fireEvent.change(filter, { target: { value: "2027-02" } });
  expect(screen.queryByRole("button", { name: /Demander une place.*21 au 22 janvier/ })).toBeNull();
  expect(screen.getByText("pour les 2 jours")).toBeVisible();
  expect(screen.getByText("Attestation incluse")).toBeVisible();
  expect(onSelect).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: /Demander une place.*18 au 19 février/ }));
  expect(onSelect).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ kind: "renew", job: "taxi" }), feb, false);
  fireEvent.click(screen.getByRole("button", { name: "Voir les autres mois" }));
  expect(filter).toHaveValue("");
  expect(screen.getByRole("button", { name: /Demander une place.*21 au 22 janvier/ })).toBeVisible();
});
