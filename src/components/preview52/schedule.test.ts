import { createElement } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { PublicSession } from "@/lib/publicSessions";
import type { Project } from "./types";
import { canRequest, deadline, parisTime, recommend, upcoming } from "./schedule";
import Calendar from "./Calendar";

const now = new Date("2026-12-19T13:00:00+01:00");
const vtc: Project = { job: "vtc", kind: "initial" };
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
    formations: { title: "Test", category, price: category === "continue-vtc" ? 170 : category === "mobilite-taxi" ? 440 : 250 },
  };
}

const january = session("jan", "2027-01-11");
const february = session("feb", "2027-02-08");
const march = session("mar", "2027-03-15");
const renew = { ...vtc, kind: "renew" } as const;

describe("Règles partagées du calendrier et du guide", () => {
  it.each(["taxi", "vtc", "vmdtr"])("réserve le soir du 11 janvier aux candidats déjà inscrits à l’écrit %s", category => {
    const evening = { ...session("jan", "2027-01-11", category), end_date: "2027-01-22" };
    for (const source_id of [null, "campus"]) {
      const row = { ...evening, source_id };
      expect(canRequest(row, false, new Date("2026-12-26T10:00:00Z"))).toBe(false);
      expect(canRequest(row, true, new Date("2027-01-10T22:59:59Z"))).toBe(true);
      expect(canRequest(row, true, new Date("2027-01-10T23:00:00Z"))).toBe(false);
    }
  });

  it("distingue la clôture à midi à Paris de la fin des cours", () => {
    expect(deadline(february)).toBe("2027-01-22");
    expect(canRequest(february, false, new Date("2027-01-22T10:59:59Z"))).toBe(true);
    expect(canRequest(february, false, new Date("2027-01-22T11:00:00Z"))).toBe(false);
    expect(canRequest(february, true, new Date("2027-01-22T11:00:00Z"))).toBe(true);
    expect(canRequest(february, true, new Date("2027-02-08T17:00:00Z"))).toBe(false);
    expect(parisTime(new Date("2027-05-01T22:00:00Z"))).toBe("2027-05-02 00:00");
  });

  it.each(["vtc", "taxi", "vmdtr", "passerelle-vtc", "passerelle-taxi", "passerelle-vmdtr"])("ferme les demandes pour %s à minuit à Paris, même en soirée", (job) => {
    const row = session("soir", "2027-02-08", job);
    const veille = new Date("2027-02-07T22:59:59Z");
    const jour = new Date("2027-02-07T23:00:00Z");
    expect(upcoming(row, veille)).toBe(true);
    expect(canRequest(row, false, veille)).toBe(false); // clôture CMA passée
    expect(canRequest(row, true, veille)).toBe(true);
    expect(canRequest({ ...row, current_participants: 10 }, true, veille)).toBe(false);
    expect(upcoming(row, jour)).toBe(false);
    expect(canRequest(row, true, jour)).toBe(false);
  });

  it("applique aussi la veille en heure d’été", () => {
    const row = session("été", "2027-07-12");
    const jour = new Date("2027-07-11T22:00:00Z");
    expect(deadline(row)).toBeUndefined();
    expect(canRequest(row, false, new Date("2027-07-11T21:59:59Z"))).toBe(true);
    expect(canRequest(row, false, jour)).toBe(false);
    expect(recommend([row], vtc, row.id, jour)).toBeUndefined();
    for (const category of ["passerelle-vtc", "passerelle-taxi", "passerelle-vmdtr"]) {
      expect(canRequest(session("autre", row.start_date, category), true, jour)).toBe(false);
    }
    expect(canRequest(session("mobilité", row.start_date, "mobilite-taxi"), false, jour)).toBe(false);
    expect(canRequest(session("autre", row.start_date, "continue-taxi"), false, jour)).toBe(false);
  });

  it.each(["continue-vtc", "continue-taxi", "continue-vmdtr", "mobilite-taxi"])(
    "contrôle à la fois le tarif, le format et la veille à Paris pour %s", category => {
      for (const [start, midnight] of [
        ["2027-01-18", "2027-01-17T23:00:00Z"],
        ["2027-07-12", "2027-07-11T22:00:00Z"],
      ]) {
        const row = { ...session("stage", start, category), web_title: "Stage 92" };
        const before = new Date(Date.parse(midnight) - 1);
        expect(canRequest(row, false, before)).toBe(true);
        expect(canRequest(row, true, new Date(midnight))).toBe(false);
        expect(canRequest({ ...row, price_override: 215 }, true, before)).toBe(false);
        expect(canRequest({ ...row, web_duration_hours: 14 }, false, before)).toBe(true);
        expect(canRequest({ ...row, web_duration_hours: 7 }, false, before)).toBe(false);
        if (category === "mobilite-taxi") {
          expect(canRequest({ ...row, web_title: "Mobilité Paris 75", web_duration_hours: 35 }, false, before)).toBe(true);
          expect(canRequest({ ...row, web_title: "Mobilité Paris 75", web_duration_hours: 14 }, false, before)).toBe(false);
        }
        expect(canRequest({ ...row, web_mode: "distance" }, true, before)).toBe(false);
      }
    },
  );

  it("ne réserve janvier qu’aux inscrits et garde mars quand l’élève le sélectionne", () => {
    expect(canRequest(january, false, now)).toBe(false);
    expect(canRequest(january, true, now)).toBe(true);
    const rows = [march, january, february];
    expect(recommend(rows, vtc, undefined, now)).toBe(february);
    expect(recommend(rows, { ...vtc, format: "night" }, march.id, now)).toBe(march);
    expect(recommend(rows, { ...vtc, format: "day" }, march.id, now)).toBeUndefined();
    expect(recommend(rows, { ...vtc, job: "taxi" }, march.id, now)).toBeUndefined();
    expect(recommend(rows, { ...vtc, kind: "bridge" }, march.id, now)).toBeUndefined();
  });

  it("saute les dates complètes et annulées sans réutiliser une sélection périmée", () => {
    const full = { ...february, current_participants: 10 };
    const cancelled = { ...march, status: "cancelled" };
    expect(recommend([full, march], vtc, full.id, now)).toBe(march);
    expect(recommend([full, cancelled], vtc, march.id, now)).toBeUndefined();
    expect(canRequest(cancelled, true, now)).toBe(false);
    expect(canRequest(full, true, now)).toBe(false);
  });

  it("n’applique pas le calendrier des écrits au renouvellement", () => {
    const dec = { ...session("dec", "2026-12-21", "continue-vtc"), max_participants: 1 };
    const jan = session("jan-fco", "2027-01-18", "continue-vtc");
    expect(recommend([dec, jan], renew, undefined, now)).toBe(jan);
    expect(deadline(jan)).toBeUndefined();
    expect(recommend([dec, { ...jan, max_participants: 1 }], renew, undefined, now)).toBeUndefined();
  });

  it("préserve le département de mobilité et ignore les cours en ligne en présentiel", () => {
    const paris = { ...session("75", "2027-01-18", "mobilite-taxi"), web_title: "Mobilité 75" };
    const hauts = { ...paris, id: "92", web_title: "Hauts-de-Seine" };
    expect(recommend([paris, hauts], { kind: "mobility", job: "taxi", sector: "92" }, "75", now)).toBe(hauts);
    expect(deadline(hauts)).toBeUndefined();
    expect(recommend([{ ...february, web_mode: "distance" }], vtc, undefined, now)).toBeUndefined();
  });
});

describe("Agenda V5.2", () => {
  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  function show(project: Project, rows: PublicSession[], status: "error" | "ready" | "loading" = "ready") {
    vi.useFakeTimers();
    vi.setSystemTime(now);
    const props = {
      project,
      rows,
      status,
      onFilter: vi.fn(),
      overviewFilter: {},
      onOverviewFilter: vi.fn(),
      onAlert: vi.fn(),
      onSelect: vi.fn(),
      onRetry: vi.fn(),
    };
    render(createElement(Calendar, props));
    return props;
  }

  it("annonce mars et le métier sans associer de session de février à l’alerte", () => {
    const project = { ...vtc, format: "night" } as const;
    const { onAlert } = show(project, [january, february]);
    fireEvent.click(screen.getByRole("button", { name: /Recevoir les dates.*Mars 2027.*VTC.*Soir/ }));
    expect(onAlert).toHaveBeenCalledWith(project, "2027-03");
  });

  it("présente février en premier sur mobile dans le même ordre de lecture et de tabulation", () => {
    const mock = window.matchMedia("(max-width: 940px)");
    vi.spyOn(window, "matchMedia").mockReturnValue({ ...mock, matches: true });
    const { onSelect } = show(vtc, [january, february]);
    expect(screen.getAllByRole("heading", { level: 3 })[0]).toHaveTextContent("Février 2027");
    fireEvent.click(screen.getByText("Déjà inscrit à l’écrit"));
    fireEvent.click(screen.getByRole("button", { name: /^11 janvier/ }));
    expect(onSelect).toHaveBeenCalledWith({ ...vtc, format: "night" }, january, true);
  });

  it("affiche les deux séances d’un même rythme et retient la bonne", () => {
    const second = session("second", "2027-02-15");
    const { onSelect } = show(vtc, [february, second]);
    expect(screen.queryByText("Choisir mes horaires")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Demander une place · Soir · 15 février/ }));
    expect(onSelect).toHaveBeenCalledWith({ ...vtc, format: "night" }, second, false);
  });

  it("conserve chaque session publiée en vue complète, avec un accès explicite aux autres objectifs", () => {
    const day = { ...february, id: "day", start_time: "09:30:00" };
    const fco = session("fco", "2027-01-18", "continue-vtc");
    const second = session("fco2", "2027-02-16", "continue-vtc");
    const taxi = session("taxi", "2027-02-19", "taxi");
    const { onSelect } = show(vtc, [day, february, march, fco, second, taxi]);
    fireEvent.click(screen.getByText(/Toutes les sessions.*VTC.*5/));
    expect(screen.queryByText(/19 février/)).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Renouvellement.*16 février/ }));
    expect(onSelect).toHaveBeenCalledWith(renew, second, false);
  });

  it("ne réutilise pas le secteur 92 après un choix explicite de la mobilité Paris", () => {
    const paris = { ...session("75", "2027-01-18", "mobilite-taxi"), web_title: "Mobilité 75" };
    const { onSelect } = show({ kind: "mobility", job: "taxi", sector: "92" }, [paris]);
    fireEvent.click(screen.getByText(/Toutes les sessions.*Taxi/));
    fireEvent.click(screen.getByRole("button", { name: /Mobilité Taxi 75/ }));
    expect(onSelect).toHaveBeenCalledWith({ kind: "mobility", job: "taxi", sector: "75" }, paris, false);
  });

  it("ne confond pas une panne avec une absence de créneaux", () => {
    const { onRetry } = show(renew, [], "error");
    expect(screen.getByRole("alert")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("article")).not.toBeInTheDocument();
  });
});
