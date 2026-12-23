import { useState } from "react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import MobilityRedirect from "@/components/formations/MobilityRedirect";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import CourseActions from "@/components/formations/CourseActions";
import FormationsSessionsSection from "@/components/formations/FormationsSessionsSection";
import type { Project } from "@/components/preview52/types";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";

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

it.each(["75", "92", ""])("ouvre le planning de mobilité Taxi pour le secteur %s et non la passerelle", (sector) => {
  function Destination() {
    const { search, hash } = useLocation();
    return <output>{search + hash}</output>;
  }
  render(
    <MemoryRouter initialEntries={["/formations/mobilite?utm_source=google&departement=" + sector + "&nom=test"]}>
      <Routes>
        <Route path="/formations/mobilite" element={<MobilityRedirect />} />
        <Route path="/" element={<Destination />} />
      </Routes>
    </MemoryRouter>,
  );
  expect(screen.getByRole("status").textContent).toBe(
    "?utm_source=google&objectif=mobilite&metier=taxi" + (sector ? "&departement=" + sector : "") + "#planning",
  );
});

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-23T09:00:00Z"));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.clearAllMocks();
});

function Course({ onRequest }: { onRequest: () => void }) {
  const [next, setNext] = useState<PublicSession>();
  const project = { kind: "initial", job: "vtc" } as const;
  return (
    <MemoryRouter>
      <CourseActions project={project} next={next} onRequest={onRequest} />
      <FormationsSessionsSection category="vtc" onNext={setNext} preferred={project} />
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
