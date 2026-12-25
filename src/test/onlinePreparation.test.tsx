import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import CataloguePrices from "@/components/formations/CataloguePrices";
import Preparation from "@/pages/PreparationExamenEnLigne";
import { activeProject } from "@/components/formations/courseLinks";
import campus from "@/data/t3pCampus.json";
import rates from "@/data/tarifs.json";
import { onlineSchema, onlinePath, onlineSeo } from "@/data/online";
import { publicPagePath } from "@/lib/analytics";

vi.mock("@/components/layout/Header", () => ({ default: () => null }));
vi.mock("@/components/layout/Footer", () => ({ default: () => null }));
vi.mock("@/components/seo/DynamicSEOHead", () => ({
  default: () => null, useDynamicH1: (_path: string, title: string) => title,
}));

const mount = (search = "") => render(<MemoryRouter initialEntries={[onlinePath + search]}><Preparation /></MemoryRouter>);
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

it("revient en haut depuis le catalogue sans écraser les arrivées sur une section", () => {
  const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => undefined);
  for (const hash of ["", "#tarifs"]) {
    const view = render(<MemoryRouter initialEntries={["/formations"]}><Routes>
      <Route path="/formations" element={<Link to={onlinePath + hash}>Initiale en ligne</Link>} />
      <Route path={onlinePath} element={<Preparation />} />
    </Routes></MemoryRouter>);
    fireEvent.click(screen.getByText("Initiale en ligne"));
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(onlineSeo.h1);
    if (!hash) expect(scroll).toHaveBeenCalledWith({ top: 0, behavior: "instant" });
    else expect(scroll).not.toHaveBeenCalled();
    view.unmount();
    scroll.mockClear();
  }
});

it("conserve uniquement la campagne depuis le catalogue de l’école", () => {
  render(<MemoryRouter initialEntries={["/formations?email=test@example.com&utm_medium=cpc&metier=taxi"]}>
    <CataloguePrices />
  </MemoryRouter>);
  expect(screen.getByRole("link", { name: "Initiale en ligne" })).toHaveAttribute("href", onlinePath + "?utm_medium=cpc");
});

it("présente les offres distinctes et les mêmes prix que le catalogue", () => {
  mount();
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(onlineSeo.h1);
  const fees = screen.getByRole("table");
  for (const [label, online, room] of [
    ["Première carte", campus.prixFormationEnLigne, rates.initiale],
    ["Passerelle", campus.prixPasserelleEnLigne, rates.passerelle],
  ] as const) {
    const row = within(fees).getByRole("row", { name: new RegExp(label) });
    expect(within(row).getAllByRole("cell").map(el => el.textContent)).toEqual([online + " €", room + " €"]);
  }
  expect(screen.getByText(campus.prixAcces + " € au total pour " + campus.dureeAccesMois + " mois")).toBeVisible();
  expect(screen.getByText("4 × " + campus.mensualiteFormationEnLigne + " € sans frais")).toBeVisible();
  expect(screen.getByRole("main")).not.toHaveTextContent(/2 h de conduite|Premium/i);
  expect(onlineSchema().url).toBe("https://ecolet3p.fr" + onlinePath);
});

it("corrige l’exemple en local et laisse l’essai sur T3P Campus", () => {
  mount("?email=test@example.com&utm_campaign=examen");
  const answer = screen.getByRole("status");
  fireEvent.click(screen.getByRole("radio", { name: "57 €" }));
  expect(answer).toHaveTextContent("Il reste 33 €");
  fireEvent.click(screen.getByRole("radio", { name: "33 €" }));
  expect(answer).toHaveTextContent("Bonne réponse");
  expect(screen.getByRole("link", { name: "Commencer l’essai" })).toHaveAttribute("href", campus.urlEssai);
  for (const link of screen.getAllByRole("link").filter(a => a.getAttribute("href")?.startsWith(campus.url))) {
    expect([campus.url, campus.urlEssai]).toContain(link.getAttribute("href"));
    expect(link).toHaveAttribute("rel", "noreferrer");
  }
});

it.each(["taxi", "vmdtr", "vtc"])("prépare un devis %s modifiable sans reprendre les champs personnels", job => {
  const search = "?metier=" + job + "&utm_campaign=guide&message=prive&email=test@example.com";
  mount(search);
  const select = screen.getByLabelText(/Métier préparé/);
  const quote = screen.getByRole("link", { name: "Demander un devis pour la pratique" });
  expect(select).toHaveValue(job);
  expect(quote).toHaveAttribute("href", "/contact?projet=pratique-en-ligne&metier=" + job + "&utm_campaign=guide#formulaire");
  fireEvent.change(select, { target: { value: "" } });
  expect(quote).toHaveAttribute("href", "/contact?projet=pratique-en-ligne&utm_campaign=guide#formulaire");
  expect(publicPagePath(onlinePath, search, "#devis")).toBe(onlinePath + "?metier=" + job + "&utm_campaign=guide#devis");
});

it("retrouve le métier du devis au retour sans modifier les paramètres du rappel", () => {
  const search = "?metier=taxi&objectif=premiere-carte";
  window.history.replaceState({ idx: 2 }, "", onlinePath + search);
  const first = mount(search);
  fireEvent.change(screen.getByLabelText(/Métier préparé/), { target: { value: "vmdtr" } });
  first.unmount();
  mount(search);
  expect(window.location.search).toBe(search);
  expect(window.history.state.idx).toBe(2);
  expect(screen.getByLabelText(/Métier préparé/)).toHaveValue("vmdtr");
  expect(screen.getByRole("link", { name: "Demander un devis pour la pratique" })).toHaveAttribute("href", "/contact?projet=pratique-en-ligne&metier=vmdtr#formulaire");
});

it("respecte le métier et l’objectif explicites du rappel, y compris pour le tarif de la passerelle", () => {
  expect(activeProject(onlinePath, "")).toBeUndefined();
  expect(activeProject(onlinePath, "?metier=taxi")).toBeUndefined();
  expect(activeProject(onlinePath, "?metier=vtc&objectif=renouvellement")).toBeUndefined();
  expect(activeProject(onlinePath, "?metier=taxi&objectif=passerelle")).toEqual({ job: "taxi", kind: "bridge", format: "online" });
  expect(activeProject(onlinePath, "?metier=vmdtr&objectif=premiere-carte")).toEqual({ job: "vmdtr", kind: "initial", format: "online" });
});
