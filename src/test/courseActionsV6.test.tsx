import { useState, type ReactNode } from "react";
import FormationTaxi from "@/pages/FormationTaxi";
import FormationVTC from "@/pages/FormationVTC";
import FormationVMDTR from "@/pages/FormationVMDTR";
import FormationContinueVTC from "@/pages/FormationContinueVTC";
import FormationContinueVMDTR from "@/pages/FormationContinueVMDTR";
import FormationContinueTaxi from "@/pages/FormationContinueTaxi";
import { courseAvailability, type CourseAvailability } from "@/components/formations/catalogueOffer";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import MobilityFormation from "@/components/formations/MobilityFormation";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import CourseActions from "@/components/formations/CourseActions";
import FormationsSessionsSection from "@/components/formations/FormationsSessionsSection";
import type { Project } from "@/components/preview52/types";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";

vi.mock("@/components/layout/Layout", () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/seo/DynamicSEOHead", () => ({
  default: () => null, useDynamicH1: (_path: string, heading: string) => heading,
}));
vi.mock("@/components/formations/NextCMASessionBanner", () => ({ default: () => null }));
vi.mock("@/components/formations/AlmaPaymentButton", () => ({ default: () => null }));
vi.mock("@/components/formations/PricingPaymentBlock", () => ({ default: () => null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
vi.mock("@/lib/publicSessions", async (original) => ({
  ...(await original<typeof import("@/lib/publicSessions")>()),
  fetchPublicSessions: vi.fn(),
}));

const open: PublicSession = {
  id: "vtc-ouvert",
  start_date: "2027-02-08",
  end_date: "2027-02-19",
  start_time: "18:00",
  end_time: "21:30",
  max_participants: 12,
  current_participants: 2,
  location: "Montrouge",
  web_mode: "sur_place",
  web_title: null,
  web_schedule: "18 h à 21 h 30",
  price_override: 970,
  formations: { title: "Formation VTC", category: "vtc", price: 990 },
};
const closed = { ...open, id: "janvier", start_date: "2027-01-11", end_date: "2027-01-22" };
const full = { ...open, id: "complet", start_date: "2027-02-01", current_participants: 12 };

it.each(["75", "92"])("ouvre la fiche mobilité Taxi %s avec la campagne de l’ancien lien", sector => {
  function Destination() {
    const { pathname, search, hash } = useLocation();
    return <output>{pathname + search + hash}</output>;
  }
  render(
    <MemoryRouter initialEntries={["/formations/mobilite?utm_source=google&departement=" + sector + "&nom=test"]}>
      <Routes>
        <Route path="/formations/mobilite" element={<MobilityFormation />} />
        <Route path="/formations/mobilite/:zone" element={<Destination />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.getByRole("status").textContent).toBe("/formations/mobilite/" + sector + "?utm_source=google#sessions");
});

it.each(["", "93"])("laisse le choix de zone pour un département absent ou non desservi (%s)", zone => {
  render(<MemoryRouter initialEntries={["/formations/mobilite?nom=test&departement=" + zone + "&gclid=essai"]}>
    <MobilityFormation />
  </MemoryRouter>);
  expect(document.querySelectorAll("#secteurs a")).toHaveLength(2);
  for (const sector of ["75", "92"]) {
    expect(document.querySelector(`#secteurs a[href="/formations/mobilite/${sector}?gclid=essai"]`)).toBeTruthy();
  }
  expect(document.querySelector("#sessions button")).toBeNull();
});

beforeEach(() => {
  vi.stubGlobal("innerWidth", 390);
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-23T09:00:00Z"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function Course({ onRequest }: { onRequest: () => void }) {
  const [next, setNext] = useState<PublicSession>();
  const [availability, setAvailability] = useState<CourseAvailability>("loading");
  const project = { kind: "initial", job: "vtc" } as const;
  return (
    <MemoryRouter>
      <CourseActions project={project} next={next} availability={availability} onRequest={onRequest} />
      <FormationsSessionsSection category="vtc" onNext={setNext} preferred={project} onAvailability={setAvailability} />
    </MemoryRouter>
  );
}

it("montre le premier créneau accessible et son tarif sans requête supplémentaire", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValue([closed, full, open]);
  const request = vi.fn();
  render(<Course onRequest={request} />);
  const label = await screen.findByRole("link", { name: /Prochaine session/ });
  expect(label).toHaveAttribute("href", "#sessions");
  expect(label).toHaveTextContent("du 8 au 19 février 2027");
  expect(label).toHaveTextContent("18 h à 21 h 30");
  expect(label).toHaveTextContent("970 €");
  expect(fetchPublicSessions).toHaveBeenCalledOnce();
  fireEvent.click(screen.getAllByRole("button", { name: "Demander une place" })[0]);
  expect(request).toHaveBeenCalledOnce();
});

it("n’annonce pas de place ouverte après clôture ou sans capacité", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValue([closed, full]);
  render(<Course onRequest={vi.fn()} />);
  expect(await screen.findByText("Complet")).toBeVisible();
  expect(screen.queryByRole("link", { name: /Prochaine session/ })).toBeNull();
  expect(screen.getByRole("link", { name: "Être rappelé" })).toHaveAttribute(
    "href", "/?objectif=premiere-carte&metier=vtc#rappel",
  );
});

const cases: [Project, string][] = [
  [{ job: "taxi", kind: "initial", sector: "92" }, "?objectif=premiere-carte&metier=taxi&departement=92"],
  [{ job: "vtc", kind: "renew" }, "?objectif=renouvellement&metier=vtc"],
  [{ job: "taxi", kind: "bridge" }, "?objectif=passerelle&metier=taxi"],
  [{ job: "vmdtr", kind: "initial", format: "night" }, "?objectif=premiere-carte&metier=vmdtr&rythme=soir"],
];

it.each(cases)("préserve le projet public du visiteur %j et exclut le reste de l’URL", (project, query) => {
  render(
    <MemoryRouter initialEntries={["/formations/taxi/92?email=prive&token=secret"]}>
      <CourseActions project={project} />
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: "Être rappelé" })).toHaveAttribute("href", "/" + query + "#rappel");
  expect(screen.getByRole("link", { name: "Voir les sessions" })).toHaveAttribute("href", "/" + query + "#planning");
});

it("conserve l’attribution de la campagne sans transférer de coordonnées", () => {
  render(
    <MemoryRouter initialEntries={["/formations/vtc?utm_source=google&gclid=t-12&utm_content=mail%40example.com&telephone=06"]}>
      <CourseActions project={{ kind: "initial", job: "vtc" }} />
    </MemoryRouter>,
  );
  expect(screen.getByRole("link", { name: "Être rappelé" })).toHaveAttribute(
    "href", "/?utm_source=google&gclid=t-12&objectif=premiere-carte&metier=vtc#rappel",
  );
});

it("distingue la date en salle des sessions à distance visibles dans la liste", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValue([
    { ...open, id: "distance", start_date: "2027-02-01", web_mode: "distance", price_override: 695 },
    open,
  ]);
  render(<Course onRequest={vi.fn()} />);
  const label = await screen.findByRole("link", { name: /Prochaine session/ });
  expect(label).toHaveTextContent("970 €");
  expect(screen.getByText("À distance")).toBeVisible();
  expect(screen.getByText("695 €")).toBeVisible();
});


it("conserve la demande saisie lors du rafraîchissement du calendrier public", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([open]).mockResolvedValue([]);
  render(<Course onRequest={vi.fn()} />);
  const listing = await screen.findByRole("article");
  fireEvent.click(within(listing).getByRole("button", { name: "Demander une place" }));
  const dialog = within(screen.getByRole("dialog"));
  fireEvent.change(dialog.getByRole("textbox", { name: "Nom" }), { target: { value: "Fictif" } });
  vi.setSystemTime(new Date("2026-12-23T09:05:00Z"));
  fireEvent.focus(window);
  await screen.findByText(/Aucune date à venir/);
  expect(fetchPublicSessions).toHaveBeenCalledTimes(2);
  expect(dialog.getByRole("textbox", { name: "Nom" })).toHaveValue("Fictif");
});

it("propose d’abord les nouvelles dates Taxi et garde le contrôle CMA pour les inscrits", async () => {
  const taxi = { ...closed, formations: { ...closed.formations, title: "Formation Taxi", category: "taxi" } };
  vi.mocked(fetchPublicSessions).mockResolvedValue([taxi]);
  render(<MemoryRouter initialEntries={["/formations/taxi"]}><FormationTaxi /></MemoryRouter>);
  const schedule = within(screen.getByRole("region", { name: "Sessions de formation initiale Taxi" }));
  const alert = await schedule.findByRole("button", { name: "Recevoir les prochaines dates" });
  const special = schedule.getByRole("button", { name: "Déjà inscrit à l’écrit" });
  expect(alert.compareDocumentPosition(special) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  expect(schedule.getByRole("link", { name: /Déjà inscrit/ })).toHaveAttribute("href", "#session-cma");
  expect(document.getElementById("session-cma")).toContainElement(special);
  expect(schedule.getByRole("link", { name: "Être rappelé" })).toHaveAttribute("aria-haspopup", "dialog");
  expect(schedule.queryByText(/places? disponibles?/)).not.toBeInTheDocument();
  fireEvent.click(alert);
  expect(await screen.findByRole("dialog", { name: "Dates de formation" })).toHaveTextContent("Première carte Taxi");
  expect(fetchPublicSessions).toHaveBeenCalledOnce();
  fireEvent.click(screen.getByRole("button", { name: "Fermer la fenêtre" }));
  fireEvent.click(screen.getByRole("button", { name: "Déjà inscrit à l’écrit" }));
  const gate = screen.getByRole("dialog", { name: "Votre dossier d’examen" });
  expect(gate).toHaveTextContent("La CMA a-t-elle déjà validé");
  expect(screen.queryByRole("textbox")).toBeNull();
  fireEvent.click(within(gate).getByRole("button", { name: /Non, voir/ }));
  const dialog = within(screen.getByRole("dialog"));
  const dates = await dialog.findByRole("button", { name: "Recevoir les prochaines dates" });
  const course = dialog.getByRole("button", { name: /Déjà inscrit à l’écrit uniquement/ });
  expect(dates.compareDocumentPosition(course) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
});

it.each([
  ["taxi", FormationContinueTaxi, "Taxi"],
  ["vtc", FormationContinueVTC, "VTC"],
  ["vmdtr", FormationContinueVMDTR, "Moto-taxi"],
] as const)("ouvre directement l’alerte de renouvellement %s sans date publiée", async (job, Page, label) => {
  vi.mocked(fetchPublicSessions).mockResolvedValue([]);
  render(<MemoryRouter initialEntries={["/formations/continue-" + job]}><Page /></MemoryRouter>);
  await screen.findByText("Aucune session publiée pour le moment.");
  expect(screen.queryByRole("button", { name: "Demander une place" })).toBeNull();
  // Le bloc des sessions et la barre mobile se relaient selon la zone à l'écran.
  const alert = { name: "Recevoir les prochaines dates" };
  const sessions = screen.getByRole("region", { name: /Sessions de formation continue/ });
  const actions = screen.getByRole("navigation", { name: "Actions rapides" });
  expect(within(actions).getByRole("button", alert)).toBeInTheDocument();
  fireEvent.click(within(sessions).getByRole("button", alert));
  const dialog = await screen.findByRole("dialog", { name: "Dates de formation" }, { timeout: 5000 });
  expect(dialog).toHaveTextContent("Renouvellement " + label);
  expect(dialog).toHaveTextContent("Cette demande ne réserve pas de place.");
  expect(dialog.querySelectorAll("input[required]")).toHaveLength(4);
  expect(fetchPublicSessions).toHaveBeenCalledOnce();
});

it("n’annonce pas de pénurie au chargement ou en erreur et rétablit le bouton après un nouvel essai", async () => {
  vi.mocked(fetchPublicSessions).mockRejectedValueOnce(new Error("hors ligne")).mockResolvedValue([open]);
  render(<Course onRequest={vi.fn()} />);
  expect(screen.getByRole("status")).toHaveTextContent("Chargement");
  expect(screen.queryByRole("button", { name: /Recevoir les prochaines dates/ })).toBeNull();
  expect(await screen.findByRole("alert")).toHaveTextContent("indisponible");
  expect(screen.queryByRole("button", { name: /Recevoir les prochaines dates/ })).toBeNull();
  expect(screen.queryByText(/Aucune date/)).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: "Réessayer" }));
  await screen.findByRole("link", { name: /Prochaine session/ });
  expect(screen.getAllByRole("button", { name: "Demander une place" })).toHaveLength(2);
});

it("respecte les horaires, le distanciel et les limites de capacité", () => {
  const project = { kind: "initial", job: "vtc" } as const;
  expect(courseAvailability([full], project, new Date())).toBe("full");
  expect(courseAvailability([closed, full], project, new Date())).toBe("registered");
  expect(courseAvailability([open], { ...project, format: "day" }, new Date())).toBe("empty");
  expect(courseAvailability([{ ...open, web_mode: "distance" }], project, new Date())).toBe("open");
});


it.each([
  ["vtc", FormationVTC],
  ["taxi", FormationTaxi],
  ["vmdtr", FormationVMDTR],
  ["continue-taxi", FormationContinueTaxi],
  ["continue-vtc", FormationContinueVTC],
  ["continue-vmdtr", FormationContinueVMDTR],
] as const)("relie les trois raccourcis à leur rubrique, même sans date publiée sur %s", async (category, Page) => {
  vi.mocked(fetchPublicSessions).mockResolvedValue([]);
  render(<MemoryRouter initialEntries={["/formations/" + category + "?utm_source=test&telephone=06"]}><Page /></MemoryRouter>);
  await screen.findByText("Aucune session publiée pour le moment.");

  const nav = within(screen.getByRole("navigation", { name: "Sur cette fiche" }));
  for (const [label, id] of [["Dates", "sessions"], ["Tarifs", "tarifs"], ["Programme", "programme"]]) {
    expect(nav.getByRole("link", { name: label })).toHaveAttribute("href", "#" + id);
    expect(document.querySelectorAll("#" + id)).toHaveLength(1);
    expect(document.getElementById(id)).toHaveAttribute("tabindex", "-1");
  }
  expect(document.getElementById("tarifs")).toHaveTextContent(/€|Prix/);
  const articles = screen.getByRole("heading", { name: "Articles utiles" }).closest("section")!;
  expect(screen.getByRole("heading", { name: "Questions fréquentes" }).compareDocumentPosition(articles)
    & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  for (const article of within(articles).getAllByRole("link")) {
    expect(article.getAttribute("href")).toMatch(/^\/blog\/.+\?utm_source=test$/);
  }
  if (category.includes("vmdtr")) expect(screen.getByText(/^VMDTR signifie/)).toBeVisible();
  if (category.startsWith("continue-")) {
    const panel = document.querySelector("#programme details")!;
    expect(panel.querySelector("ul")).not.toBeVisible();
    fireEvent.click(panel.querySelector("summary")!);
    expect(panel.querySelector("ul")).toBeVisible();
  }
});

it("annonce les places disponibles et distingue les sessions complètes ou réservées", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValue([open, { ...open, id: "unique", current_participants: 11 }, full, closed]);
  render(<Course onRequest={vi.fn()} />);
  expect(await screen.findByText("10 places disponibles")).toBeVisible();
  expect(screen.getByText("1 place disponible")).toBeVisible();
  expect(screen.getByText("Complet")).toBeVisible();
  const reserved = screen.getByText(/Inscriptions à l’écrit closes/).closest("article")!;
  expect(reserved).not.toHaveTextContent(/places? disponibles?/);
});

it("présente les dates et la confirmation CMA en Moto-taxi sans modifier le titre source", async () => {
  const moto = {
    ...closed, id: "moto", price_override: null,
    formations: { title: "Formation VMDTR", category: "vmdtr", price: 990 },
  };
  vi.mocked(fetchPublicSessions).mockResolvedValue([moto]);
  render(<MemoryRouter><FormationsSessionsSection category="vmdtr" /></MemoryRouter>);
  expect(await screen.findByRole("heading", { name: "Formation Moto-taxi" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: /Déjà inscrit à l’écrit/ }));
  const dialog = await screen.findByRole("dialog");
  expect(dialog).toHaveTextContent("Formation Moto-taxi · du 11 au 22 janvier 2027");
  expect(dialog).not.toHaveTextContent("VMDTR");
  expect(moto.formations.title).toBe("Formation VMDTR");
});

it.each([
  ["taxi", FormationTaxi, "Territoire et réglementation locale", "gestion spécifique au taxi", "LEGIARTI000049335667"],
  ["vmdtr", FormationVMDTR, "Réglementation VMDTR et sécurité à moto", "développement commercial spécifiques au VMDTR", "LEGIARTI000049335664"],
] as const)("sépare les 5 modules communs des 2 spécifiques sur la fiche initiale %s", async (job, Page, first, second, article) => {
  vi.mocked(fetchPublicSessions).mockResolvedValue([]);
  render(<MemoryRouter initialEntries={["/formations/" + job]}><Page /></MemoryRouter>);
  await screen.findByText("Aucune session publiée pour le moment.");
  const panel = within(document.querySelector<HTMLElement>("#programme")!);
  const common = panel.getByRole("group", { name: "5 modules communs" });
  const special = panel.getByRole("group", { name: /2 modules spécifiques/ });
  expect(within(common).getAllByRole("heading")).toHaveLength(5);
  expect(within(special).getAllByRole("heading")).toHaveLength(2);
  expect(common).toHaveTextContent("Français");
  expect(common).toHaveTextContent("Anglais de niveau A2");
  expect(special).toHaveTextContent(first);
  expect(special).toHaveTextContent(second);
  expect(screen.getByRole("link", { name: /épreuves écrites .*Légifrance/ }).getAttribute("href")).toContain(article);
  expect(document.body).not.toHaveTextContent(/Premium|1\s?190\s?€|Depuis 2014/i);
});
