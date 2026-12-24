import { cleanup, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import { HelmetProvider } from "react-helmet-async";
import { bridgeInfo, initialSchema } from "@/data/initialCourses";
import { almaOffers } from "@/lib/almaValidation";
import PasserelleVtcTaxi from "@/pages/PasserelleVtcTaxi";
import { activeProject } from "./courseLinks";
import { catalogueOffer } from "./catalogueOffer";

vi.mock("@/hooks/usePublicSchedule", () => ({
  usePublicSchedule: (category: string) => {
    expect(category).toMatch(/^passerelle-(vtc|taxi|vmdtr)$/);
    return { status: "ready", rows: [], onRetry: vi.fn() };
  },
}));
afterEach(cleanup);

function open(uri: string) {
  render(<HelmetProvider><MemoryRouter initialEntries={[uri]}><PasserelleVtcTaxi /></MemoryRouter></HelmetProvider>);
}

it("laisse le choix ouvert et conserve seulement la campagne pour les trois destinations", () => {
  open("/passerelle-vtc-taxi?metier=autre&objectif=mobilite&nom=perso&utm_source=campagne");
  const links = within(screen.getByRole("navigation", { name: "Quel métier visez-vous ?" })).getAllByRole("link");
  expect(links.map(l => l.getAttribute("href"))).toEqual(["vtc", "taxi", "vmdtr"].map(j => "/passerelles/" + j + "?utm_source=campagne"));
  expect(activeProject("/passerelle-vtc-taxi", "?objectif=mobilite")).toBeUndefined();
  expect(screen.queryByText("Demander une place")).toBeNull();
});

it.each(["vtc", "taxi", "vmdtr"] as const)("conserve le même métier pour le planning, le rappel, le paiement et le référencement vers %s", job => {
  const { path, label, title, price } = bridgeInfo(job);
  const old = "/passerelle-vtc-taxi";
  const conflict = "?metier=" + (job === "taxi" ? "vtc" : "taxi") + "&objectif=premiere-carte";
  const category = "passerelle-" + job;
  const project = { kind: "bridge", job };
  expect(activeProject(path, conflict)).toMatchObject(project);
  expect(activeProject(old, "?metier=" + job)).toMatchObject(project);
  expect(catalogueOffer({ category, formationTitle: title }).project).toMatchObject(project);
  expect(almaOffers.find(f => f.id === category)).toMatchObject({ title, amountCents: price * 100 });
  expect(initialSchema(job, true).offers.map(o => o.price)).toEqual([665, 396]);
  for (const route of [path + conflict, old + "?metier=" + job]) {
    open(route);
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Passerelle " + label);
    expect(screen.getByRole("region", { name: "Sessions de passerelle " + label })).toHaveTextContent("Aucune session publiée");
    expect(document.querySelector(".br-links [aria-current=page]")).toHaveAttribute("href", path);
    expect(document.querySelector(".vr-hero")).not.toHaveTextContent(/\b(2|7|14|35) h\b/);
    expect(document.querySelector("#questions")).toHaveTextContent("En salle comme en ligne");
    expect(document.querySelector("#tarifs")).toHaveTextContent("166,25 €");
    expect(document.querySelector("#en-ligne")).toHaveTextContent("sur devis au premier passage");
    cleanup();
  }
});
