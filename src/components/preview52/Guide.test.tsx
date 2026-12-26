import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { PublicSession } from "@/lib/publicSessions";
import Guide from "./Guide";

function session(id: string, start: string, category = "vtc"): PublicSession {
  return {
    id,
    start_date: start,
    end_date: null,
    start_time: "18:00:00",
    end_time: "21:30:00",
    current_participants: 1,
    max_participants: 10,
    price_override: null,
    location: "Montrouge",
    web_mode: null,
    web_title: null,
    web_schedule: null,
    formations: { title: "Test", category, price: category === "continue-vtc" ? 170 : null },
  };
}

function open(rows: PublicSession[] = [], selectedId?: string) {
  const handlers = { onRequest: vi.fn(), onPick: vi.fn(), onSelect: vi.fn(), onRetry: vi.fn() };
  render(<Guide {...handlers} status="ready" rows={rows} selectedId={selectedId} />);
  return handlers;
}

function choose(...labels: string[]) {
  for (const name of labels) fireEvent.click(screen.getByRole("button", { name }));
}

describe("Guide de formation", () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date("2026-12-19T13:00:00+01:00"));
  });
  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it("ignore un renouvellement complet et propose le suivant", () => {
    const full = { ...session("dec", "2026-12-21", "continue-vtc"), current_participants: 10 };
    const next = session("jan", "2027-01-18", "continue-vtc");
    const handlers = open([full, next]);
    choose("Renouveler ma carte", "VTC", "Le prochain créneau", "Choisir ce créneau");
    expect(handlers.onSelect).toHaveBeenCalledWith({ job: "vtc", kind: "renew" }, next, false);
  });

  it("reprend le cours de mars sélectionné malgré février ouvert", () => {
    const march = session("mar", "2027-03-15");
    const handlers = open([session("feb", "2027-02-08"), march], march.id);
    choose("Devenir chauffeur", "VTC", "Après le travail");
    expect(handlers.onSelect).not.toHaveBeenCalled();
    choose("Choisir ce créneau");
    expect(handlers.onSelect).toHaveBeenCalledWith(
      { job: "vtc", kind: "initial", format: "night" },
      march,
      false,
    );
  });

  it("propose une alerte sans identifiant lorsque l’écrit est clos", () => {
    const handlers = open([session("jan", "2027-01-11")]);
    choose("Devenir chauffeur", "VTC", "Après le travail", "Recevoir les dates");
    expect(handlers.onRequest).toHaveBeenCalledWith({
      type: "alert",
      project: { job: "vtc", kind: "initial", format: "night" },
      month: "",
    });
  });

  it("identifie la passerelle en salle pour la pratique", () => {
    const handlers = open();
    choose("Préparer la pratique", "Taxi", "Passerelle en salle · 665 €", "Être rappelé");
    expect(handlers.onRequest).toHaveBeenCalledWith({
      type: "callback",
      project: { job: "taxi", kind: "bridge", format: "day" },
    });
  });

  it("attend le choix d’une formule avant un devis de conduite Campus", () => {
    const handlers = open();
    choose("Préparer la pratique", "Taxi", "Avec la formule Campus en ligne");
    expect(handlers.onRequest).not.toHaveBeenCalled();
    choose("Passerelle · Être rappelé");
    expect(handlers.onRequest).toHaveBeenCalledWith({
      type: "quote",
      project: { job: "taxi", kind: "bridge", format: "online" },
    });
  });
});
