import { expect, it } from "vitest";
import type { PublicSession } from "@/lib/publicSessions";
import { catalogueDates, selectedOfferId } from "./dates";

const now = new Date("2026-12-25T10:00:00Z");
function date(id: string, category: string, changes: Partial<PublicSession> = {}): PublicSession {
  return {
    id, start_date: "2027-02-01", end_date: "2027-02-05", start_time: "09:30", end_time: "17:30",
    current_participants: 1, max_participants: 10, location: "Montrouge (92)",
    price_override: null, web_mode: "sur_place", web_schedule: null, web_title: null,
    formations: { title: id, category, price: 990 }, ...changes,
  };
}

it("classe les dates ouvertes, réservées puis complètes sans modifier la source", () => {
  const cma = date("inscrits", "taxi", { start_date: "2027-01-11", end_date: "2027-01-15" });
  const full = date("complet", "taxi", { current_participants: 10 });
  const open = date("ouvert", "vtc");
  const past = date("passé", "vtc", { start_date: "2026-12-01", end_date: null });
  const rows = [full, cma, past, open];
  expect(catalogueDates(rows, "", now)).toEqual({ rows: [open, cma, full], uncertain: false });
  expect(rows).toEqual([full, cma, past, open]);
});

it("distingue la journée, la soirée et la distance datée de l'accès autonome", () => {
  const day = date("jour", "taxi");
  const night = date("soir", "taxi", { start_time: "17:00", end_time: "21:00" });
  const distance = date("visio", "taxi", { web_mode: "distance" });
  const bridge = date("passerelle", "passerelle-taxi", { price_override: 665 });
  const rows = [night, day, distance, bridge];
  expect(catalogueDates(rows, "", now).rows).toContain(distance);
  expect(catalogueDates(rows, "initiale-taxi-journee", now).rows).toEqual([day]);
  expect(catalogueDates(rows, "initiale-taxi-soiree", now).rows).toEqual([night]);
  expect(catalogueDates(rows, "passerelle-taxi", now).rows).toEqual([bridge]);
  for (const id of ["initiale-taxi-en-ligne", "initiale-taxi", "taxi", "taxi-journee"]) {
    expect(catalogueDates(rows, id, now).rows).toEqual([]);
  }
});

it("sépare les mobilités par titre, signale les zones ambiguës et isole les anomalies du filtre concerné", () => {
  const paris = date("Paris", "mobilite-taxi", { price_override: 440 });
  const other = date("Hauts-de-Seine", "mobilite-taxi", { price_override: 440 });
  const wrong = date("75", "mobilite-taxi", { price_override: 250 });
  const ambiguous = date("Mobilité", "mobilite-taxi", { price_override: 440, web_title: "75 ou 92" });
  const rows = [paris, other, wrong];
  expect(catalogueDates(rows, "mobilite-75", now)).toEqual({ rows: [paris], uncertain: true });
  expect(catalogueDates(rows, "mobilite-92", now)).toEqual({ rows: [other], uncertain: false });
  for (const offer of ["", "mobilite-75", "mobilite-92"]) {
    expect(catalogueDates([ambiguous], offer, now)).toEqual({ rows: [], uncertain: true });
  }
  expect(catalogueDates([ambiguous], "continue-taxi", now)).toEqual({ rows: [], uncertain: false });
});

it("exclut la continue dès minuit à Paris, sans annoncer une erreur de tarif", () => {
  const stage = date("stage", "continue-vmdtr", { price_override: 250 });
  const before = new Date("2027-01-31T22:59:59Z");
  const after = new Date("2027-01-31T23:00:00Z");
  for (const offer of ["", "continue-vmdtr"]) {
    expect(catalogueDates([stage], offer, before)).toEqual({ rows: [stage], uncertain: false });
    expect(catalogueDates([stage], offer, after)).toEqual({ rows: [], uncertain: false });
  }
});

it("n'attribue ni tarif incohérent ni formation continue générique à un métier", () => {
  const bad = date("stage", "continue-vtc", { price_override: 250 });
  const legacy = date("ancien", "continue");
  const valid = date("VTC", "continue-vtc", { price_override: 170 });
  for (const item of [bad, legacy, { ...valid, web_mode: "distance" }]) {
    expect(catalogueDates([item, valid], "continue-vtc", now)).toEqual({ rows: [valid], uncertain: true });
  }
  expect(catalogueDates([bad], "continue-taxi", now)).toEqual({ rows: [], uncertain: false });
});

it.each([
  ["formation-anglais", "anglais"], ["formation-gestion", "gestion"],
  ["formation-pmr", "tpmr"], ["recup-points", "recuperation-points"],
])("ne mélange pas %s avec les formations T3P", (id, category) => {
  const item = date(id, category);
  const rows = [item, date("taxi", "taxi")];
  expect(catalogueDates(rows, id, now)).toEqual({ rows: [item], uncertain: false });
  expect(catalogueDates(rows, "formation-admin", now).rows).toEqual([]);
});

it.each([
  ["?metier=taxi&objectif=premiere-carte&rythme=journee", "initiale-taxi-journee"],
  ["?metier=vtc&objectif=premiere-carte&rythme=soir", "initiale-vtc-soiree"],
  ["?metier=vmdtr&objectif=premiere-carte&rythme=soiree", "initiale-vmdtr-soiree"],
  ["?metier=vmdtr&objectif=renouvellement", "continue-vmdtr"],
  ["?metier=taxi&objectif=passerelle&utm_campaign=hiver", "passerelle-taxi"],
  ["?metier=taxi&objectif=mobilite&departement=75", "mobilite-75"],
])("retrouve le choix explicite %s", (query, expected) => {
  expect(selectedOfferId(query)).toBe(expected);
});

it("n'invente aucun choix quand l'adresse est incomplète ou contradictoire", () => {
  for (const query of [
    "", "?utm_source=taxi", "?metier=taxi", "?objectif=renouvellement",
    "?metier=taxi&objectif=premiere-carte", "?metier=taxi&objectif=premiere-carte&rythme=distance",
    "?metier=taxi&objectif=passerelle&rythme=en-ligne", "?metier=taxi&objectif=mobilite",
    "?metier=vtc&objectif=mobilite&departement=92", "?objectif=mobilite&departement=75",
    "?metier=taxi&metier=vtc&objectif=passerelle",
  ]) expect(selectedOfferId(query)).toBe("");
});
