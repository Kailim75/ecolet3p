import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import Formations from "@/pages/Formations";
import { catalogueOffers, catalogueSchema, catalogueSeo, coursesOnline, groups, programPath } from "@/data/catalogue";
import { withCampaign } from "../formations/courseLinks";
import { almaOffers } from "@/lib/almaValidation";
import { publicPagePath } from "@/lib/analytics";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";
import { showCatalogueDialog } from "./dialog";

vi.mock("@/components/layout/Header", () => ({ default: () => null }));
vi.mock("@/components/layout/Footer", () => ({ default: () => null }));
vi.mock("@/components/seo/DynamicSEOHead", () => ({
  default: () => null, useDynamicH1: (_path: string, title: string) => title,
}));
vi.mock("@/lib/publicSessions", async importOriginal => ({
  ...await importOriginal<typeof import("@/lib/publicSessions")>(), fetchPublicSessions: vi.fn(),
}));
vi.mock("./dialog", () => ({ showCatalogueDialog: vi.fn() }));

function mount(query = "") {
  return render(<MemoryRouter initialEntries={["/formations" + query]}><Formations /></MemoryRouter>);
}

function date(id: string, category: string, title: string, price: number): PublicSession {
  return {
    id, start_date: "2099-01-03", end_date: "2099-01-04", start_time: "09:30", end_time: "17:30",
    current_participants: 1, max_participants: 10, location: "Montrouge (92)",
    price_override: null, web_mode: "sur_place", web_schedule: null, web_title: null,
    formations: { title, category, price },
  };
}

afterEach(() => {
  cleanup();
  vi.resetAllMocks();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

it("propose les 19 offres distinctes et les échéances autorisées, sans packs ni doublon Taxi", () => {
  vi.mocked(fetchPublicSessions).mockResolvedValue([]);
  const { container } = mount("?email=test@example.com&utm_medium=cpc&metier=taxi&objectif=renouvellement");
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(catalogueSeo.h1);
  expect(screen.getByRole("main")).not.toHaveTextContent(/Premium|packs|2 h de conduite|2014|94 %/i);
  const items = [...container.querySelectorAll<HTMLElement>("[data-offer]")];
  const ids = items.map(el => el.dataset.offer);
  expect(new Set(ids).size).toBe(19);
  expect(ids).toHaveLength(19);
  expect(ids).not.toContain("renouvellement-carte-pro");
  for (const [i, el] of items.entries()) {
    const offer = catalogueOffers[i];
    expect(el.dataset.offer).toBe(offer.id);
    const link = el.querySelector(".cat-program")!;
    expect(link).toHaveAttribute("href", withCampaign(programPath(offer), "?utm_medium=cpc"));
    expect(link).toHaveAttribute("href", expect.stringMatching(/utm_medium=cpc(#sessions)?$/));
    expect(el).toHaveTextContent(offer.price + " €");
    if (offer.id !== "recup-points") {
      const alma = almaOffers.find(f => f.id === offer.id);
      expect(alma?.amountCents).toBe(offer.price * 100);
      expect(el.querySelector("[data-pay]")).toHaveAttribute("data-pay", offer.id);
      expect(el).toHaveTextContent("4 × " + (offer.price / 4).toFixed(2).replace(".", ",") + " €");
    } else expect(el.querySelector("[data-pay]")).toBeNull();
  }
  expect(catalogueSchema().mainEntity.numberOfItems).toBe(20);
});

it("n’attribue pas la campagne à une autre offre et limite la mesure aux paramètres autorisés", () => {
  const search = "?metier=taxi&objectif=premiere-carte&rythme=soir&message=prive&email=test@example.com&utm_source=guide";
  expect(publicPagePath("/formations", search, "#sessions")).toBe("/formations?metier=taxi&objectif=premiere-carte&rythme=soir&utm_source=guide#sessions");
  expect(publicPagePath("/formations", "?departement=93&rythme=inconnu", "#prenom")).toBe("/formations");
});

it("compare les formules avant le choix du métier et ne transmet que la campagne", () => {
  vi.mocked(fetchPublicSessions).mockResolvedValue([]);
  const { container } = mount("?utm_medium=cpc&email=prive&metier=taxi");
  const panel = container.querySelector<HTMLElement>("#initiales")!;
  const choice = panel.querySelector<HTMLElement>('[data-format="online"]')!;
  expect(panel.querySelector('[data-format="room"]')).toHaveTextContent(groups[0].price + " €");
  expect(choice).toHaveTextContent(coursesOnline[0].price + " €");
  expect(panel.querySelectorAll(".cat-list:not([hidden]) a")).toHaveLength(3);
  expect(panel.querySelector(".cat-list:not([hidden]) a")).toHaveAttribute("href", "/formations/taxi?utm_medium=cpc");
  fireEvent.click(choice);
  expect(choice).toHaveAttribute("aria-pressed", "true");
  expect(panel.querySelector(".cat-quick")).toHaveAttribute("hidden");
  expect(panel.querySelector(".cat-list:not([hidden]) a")).toHaveAttribute("href", "/formations/taxi?formule=en-ligne&utm_medium=cpc");
  expect(panel.querySelectorAll(".cat-list:not([hidden]) a")[1]).toHaveAttribute("href", "/formations/vtc?formule=en-ligne&utm_medium=cpc");
  fireEvent.click(panel.querySelector('[data-format="room"]')!);
  expect(panel.querySelector(".cat-quick")).not.toHaveAttribute("hidden");
});

it("synchronise le menu et le sélecteur mobile en conservant les liens directs historiques", () => {
  vi.mocked(fetchPublicSessions).mockResolvedValue([]);
  history.replaceState({ idx: 3 }, "", "/formations#recup-points");
  const { container } = mount();
  const menu = container.querySelector("select#projet-catalogue")!;
  expect(menu).toHaveValue("complementaires");
  expect(container.querySelector("#complementaires")).not.toHaveAttribute("hidden");
  fireEvent.click(container.querySelector('[data-project-link="passerelles"]')!);
  expect(menu).toHaveValue("passerelles");
  const bridge = container.querySelector<HTMLElement>("#passerelles")!;
  const online = bridge.querySelector<HTMLElement>('[data-format="online"]')!;
  expect(online).toHaveTextContent(coursesOnline[1].price + " €");
  fireEvent.click(online);
  expect(bridge.querySelector(".cat-list:not([hidden]) a")).toHaveAttribute("href", "/passerelles/taxi?formule=en-ligne");
  expect(history.state).toMatchObject({ idx: 3, catalogueOnline: true });
  fireEvent.change(menu, { target: { value: "mobilite" } });
  expect(bridge).toHaveAttribute("hidden");
  expect(container.querySelector('[data-project-link="mobilite"]')).toHaveAttribute("aria-current", "true");
  expect(container.querySelector("#mobilite .cat-list a")).toHaveAttribute("href", "/formations/mobilite/75#sessions");
  expect(location.hash).toBe("#mobilite");
});

it("partage un planning, synchronise les deux filtres et distingue les secteurs 75 et 92", async () => {
  vi.stubGlobal("IntersectionObserver", undefined);
  const rows = [date("p", "mobilite-taxi", "Mobilité Taxi 75", 440), date("h", "mobilite-taxi", "Mobilité Taxi 92", 440)];
  vi.mocked(fetchPublicSessions).mockResolvedValue(rows);
  mount();
  const panel = screen.getByRole("region", { name: "Prochaines sessions" });
  await waitFor(() => expect(within(panel).getAllByRole("article")).toHaveLength(2));
  const top = screen.getByLabelText("Quelle formation cherchez-vous ?");
  const bottom = screen.getByLabelText("Filtrer par formation");
  fireEvent.change(top, { target: { value: "mobilite-92" } });
  expect(bottom).toHaveValue("mobilite-92");
  expect(within(panel).getByRole("article")).toHaveTextContent("Mobilité Taxi 92");
  fireEvent.change(bottom, { target: { value: "mobilite-75" } });
  expect(top).toHaveValue("mobilite-75");
  fireEvent.click(within(panel).getByRole("button", { name: /Demander une place/ }));
  await waitFor(() => expect(showCatalogueDialog).toHaveBeenCalledWith(
    { type: "place", row: rows[0] }, expect.any(HTMLElement), expect.any(Function),
  ));
  expect(fetchPublicSessions).toHaveBeenCalledTimes(1);
});

it("retrouve le filtre au retour même après la création d’une ancre native", () => {
  vi.stubGlobal("IntersectionObserver", undefined);
  vi.mocked(fetchPublicSessions).mockResolvedValue([]);
  history.replaceState({ idx: 2 }, "", "/formations");
  const first = mount();
  fireEvent.change(screen.getByLabelText("Quelle formation cherchez-vous ?"), { target: { value: "continue-taxi" } });
  expect(history.state).toMatchObject({ idx: 2, catalogueFilter: "continue-taxi" });
  history.replaceState(null, "", "/formations#sessions");
  window.dispatchEvent(new HashChangeEvent("hashchange"));
  first.unmount();
  mount();
  expect(screen.getByLabelText("Filtrer par formation")).toHaveValue("continue-taxi");
});

it("distingue la panne du planning, le planning vide et les places complètes", async () => {
  vi.stubGlobal("IntersectionObserver", undefined);
  const row = { ...date("f", "continue-taxi", "Taxi", 250), current_participants: 10 };
  vi.mocked(fetchPublicSessions).mockRejectedValueOnce(new Error()).mockResolvedValue([row]);
  mount();
  const panel = within(screen.getByRole("region", { name: "Prochaines sessions" }));
  fireEvent.click(await panel.findByRole("button", { name: "Réessayer" }));
  expect(await panel.findByText("Complet")).toBeVisible();
  expect(panel.queryByRole("button", { name: /Demander une place/ })).toBeNull();
  fireEvent.change(screen.getByLabelText("Filtrer par formation"), { target: { value: "continue-vtc" } });
  expect(panel.getByText("Aucune date à venir pour ce choix.")).toBeVisible();
  expect(panel.getByRole("button", { name: "Demander un rappel" })).toBeVisible();
});
