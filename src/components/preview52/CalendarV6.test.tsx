import { useState, type ComponentProps } from "react";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { PublicSession } from "@/lib/publicSessions";
import Calendar from "./Calendar";
import type { OverviewFilter } from "./types";

vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

function session(category: string, start_date: string, extras: Partial<PublicSession> = {}): PublicSession {
  return {
    id: category + start_date,
    start_date,
    end_date: null,
    start_time: "09:30",
    end_time: "17:30",
    web_mode: null,
    max_participants: 15,
    current_participants: 1,
    price_override: null,
    web_title: null,
    web_schedule: null,
    location: "Montrouge",
    formations: { title: "Formation", category, price: category === "continue-vtc" ? 170 : category.startsWith("continue-") ? 250 : 990 },
    ...extras,
  };
}

function OverviewCalendar({ family, onOverview, ...props }:
  Omit<ComponentProps<typeof Calendar>, "overviewFilter" | "onOverviewFilter"> & { family?: OverviewFilter["kind"] }) {
  const [filter, setFilter] = useState<OverviewFilter>({ kind: family });
  return <Calendar {...props} overviewFilter={filter} onOverviewFilter={setFilter}
    onOverview={() => { setFilter({}); onOverview?.(); }} />;
}

function show(rows: PublicSession[], status: "loading" | "ready" | "error" = "ready") {
  const handlers = { onAlert: vi.fn(), onCallback: vi.fn(), onSelect: vi.fn(), onFilter: vi.fn(), onRetry: vi.fn() };
  render(<OverviewCalendar {...handlers} overview project={{ job: "vtc", kind: "initial" }} status={status} rows={rows} />);
  return handlers;
}

const group = (name: string) => within(screen.getByRole("group", { name }));
const first = session("taxi", "2027-02-08", { web_mode: "distance", price_override: 870, web_schedule: "18 h à 21 h 30" });
const renew = session("continue-vmdtr", "2027-01-21", { price_override: 250 });
const mobility = session("mobilite-taxi", "2027-01-18", { web_title: "Mobilité Taxi 92", price_override: 440 });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-23T09:00:00Z"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("affiche les trois familles et permet de rappeler le bon stagiaire sans privilégier le VTC", () => {
  const { onSelect, onCallback } = show([first, renew, mobility, first]);
  const initial = group("Formation initiale");
  expect(initial.getByText("Taxi · À distance · 8 février")).toBeVisible();
  expect(initial.getByText("18 h à 21 h 30")).toBeVisible();
  expect(initial.getByText("870 €")).toBeVisible();
  expect(initial.getAllByRole("button", { name: /Demander une place/ })).toHaveLength(1);
  fireEvent.click(initial.getByRole("button", { name: /Être rappelé · 8 février .*Taxi · À distance/ }));
  expect(onCallback).toHaveBeenCalledWith({ kind: "initial", job: "taxi", format: "distance" }, first, false);
  expect(onSelect).not.toHaveBeenCalled();
  const fc = group("Formation continue");
  expect(fc.getByText(/Moto-taxi · 21 janvier/)).toBeVisible();
  expect(fc.getByText("250 €")).toBeVisible();
  expect(fc.queryByText(/Clôture/)).toBeNull();
  const stage = group("Mobilité Taxi");
  expect(stage.getByText(/Hauts-de-Seine · 92/)).toBeVisible();
  fireEvent.click(stage.getByRole("button", { name: /Demander une place/ }));
  expect(onSelect).toHaveBeenCalledWith({ kind: "mobility", job: "taxi", sector: "92" }, mobility, false);
});

it("renvoie à l’école les tarifs particuliers et les stages à distance, même en vue générale", () => {
  show([
    session("continue-taxi", "2027-01-18", { price_override: 215 }),
    session("continue-vtc", "2027-01-19", { web_mode: "distance" }),
    { ...mobility, price_override: 500 },
  ]);
  for (const name of ["Formation continue", "Mobilité Taxi"]) {
    expect(group(name).getByRole("link", { name: "Contacter l’école" })).toHaveAttribute("href", "/contact#joindre");
    expect(group(name).queryByRole("button", { name: /Demander une place|Être rappelé/ })).toBeNull();
  }
});

it("distingue les dossiers CMA déjà validés, les sessions complètes et celles ouvertes à tous", () => {
  const closed = session("vtc", "2027-01-11");
  const full = session("continue-taxi", "2027-01-25", { current_participants: 15 });
  const cancelled = { ...session("taxi", "2027-03-16"), status: "cancelled" };
  const { onCallback } = show([full, closed, first, cancelled, session("vtc", "2026-12-01")]);
  expect(screen.queryByText(/16 mars|1 décembre/)).toBeNull();
  const fc = group("Formation continue");
  expect(fc.queryByRole("button", { name: /Demander une place|Être rappelé/ })).toBeNull();
  expect(fc.getAllByText(/Complet/).length).toBeGreaterThan(0);
  const initial = group("Formation initiale");
  fireEvent.click(initial.getByText("Déjà inscrit à l’écrit"));
  fireEvent.click(initial.getByRole("button", { name: /Être rappelé · 11 janvier/ }));
  expect(onCallback).toHaveBeenCalledWith({ kind: "initial", job: "vtc", format: "day" }, closed, true);
});

it("conserve toutes les dates et filtre le métier indépendamment du type de formation", () => {
  const last = session("continue-vtc", "2027-03-12");
  const { onSelect } = show([first, renew, mobility, last, session("continue-taxi", "2027-02-09")]);
  fireEvent.click(screen.getByText("Voir une autre session"));
  fireEvent.click(screen.getByRole("button", { name: /Demander une place · Stage · 12 mars/ }));
  expect(onSelect).toHaveBeenCalledWith({ kind: "renew", job: "vtc" }, last, false);
  fireEvent.click(group("Métier").getByRole("button", { name: "Taxi" }));
  expect(screen.queryByText(/12 mars/)).toBeNull();
  expect(screen.getByText(/Taxi · 9 février/)).toBeVisible();
  expect(screen.getByText(/Hauts-de-Seine · 92/)).toBeVisible();
  fireEvent.click(screen.getByText("Modifier"));
  fireEvent.click(screen.getByRole("button", { name: "À distance" }));
  expect(screen.queryByText(/9 février/)).toBeNull();
  expect(screen.getByText("Taxi · À distance · 8 février")).toBeVisible();
});

it("propose les dates du bon parcours Taxi, puis une place dès la publication du stage", () => {
  const { onAlert } = show([session("taxi", "2027-01-11"), renew]);
  fireEvent.click(group("Métier").getByRole("button", { name: "Taxi" }));
  const fc = group("Formation continue");
  const alert = fc.getByRole("button", { name: /Recevoir les dates · Renouvellement · Taxi/ });
  expect(alert).toHaveTextContent("Recevoir les dates");
  fireEvent.click(alert);
  expect(onAlert).toHaveBeenCalledWith({ job: "taxi", kind: "renew" }, "");
  fireEvent.click(group("Formation initiale").getByRole("button", { name: /Recevoir les dates · Première carte · Taxi/ }));
  expect(onAlert).toHaveBeenLastCalledWith({ job: "taxi", kind: "initial" }, "");

  cleanup();
  const stage = session("continue-taxi", "2027-01-21", { end_date: "2027-01-22", price_override: 250 });
  const { onSelect } = show([stage]);
  fireEvent.click(group("Métier").getByRole("button", { name: "Taxi" }));
  const ready = group("Formation continue");
  expect(ready.queryByRole("button", { name: /Recevoir les dates/ })).toBeNull();
  fireEvent.click(ready.getByRole("button", { name: /Demander une place · Stage · 21 au 22 janvier · 250/ }));
  expect(onSelect).toHaveBeenCalledWith({ job: "taxi", kind: "renew" }, stage, false);
});

it("en cas d’échec, propose de réessayer sans publier de prix ou de date de repli", () => {
  const { onRetry } = show([first], "error");
  expect(screen.queryByText(/870|8 février/)).toBeNull();
  expect(screen.getByRole("alert")).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
  expect(onRetry).toHaveBeenCalledOnce();
});

it("ouvre le bon type demandé depuis l’accueil et restitue tous les métiers", () => {
  const handlers = { onAlert: vi.fn(), onSelect: vi.fn(), onFilter: vi.fn(), onRetry: vi.fn(), onOverview: vi.fn() };
  const display = (family: "renew" | "mobility") => (
    <OverviewCalendar key={family} {...handlers} overview family={family} project={{ job: "vtc", kind: "initial" }}
      status="ready" rows={[first, mobility, renew]} />
  );
  const { rerender } = render(display("renew"));
  expect(screen.getByText(/Moto-taxi · 21 janvier/)).toBeVisible();
  expect(screen.queryByText(/Taxi · À distance/)).toBeNull();
  rerender(display("mobility"));
  expect(screen.queryByText(/Moto-taxi · 21 janvier/)).toBeNull();
  expect(screen.getByText(/Hauts-de-Seine · 92 · 18 janvier/)).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Toutes les formations" }));
  expect(handlers.onOverview).toHaveBeenCalledOnce();
  expect(screen.getByText(/Moto-taxi · 21 janvier/)).toBeVisible();
  expect(screen.getByText(/Taxi · À distance/)).toBeVisible();
});
