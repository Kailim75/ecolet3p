import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import About from "@/pages/About";
import { activeProject } from "@/components/formations/courseLinks";
import { directory, schoolSchema } from "@/data/school";
import pages from "@/data/seoPages.json";
import { libelleAvisGoogle, urlAvisGoogle } from "@/lib/avis";

vi.mock("@/components/seo/DynamicSEOHead", () => ({ default: () => null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

const path = "/a-propos";
const query = "?metier=taxi&objectif=renouvellement&utm_source=lettre&nom=prive";

function school() {
  render(<MemoryRouter initialEntries={[path + query]}><About /></MemoryRouter>);
  return within(screen.getByRole("main"));
}

it("permet de vérifier les agréments et l’identité de l’école", () => {
  const page = school();
  expect(page.getByRole("heading", { level: 1 })).toHaveTextContent(pages[path].h1);
  expect(document.body).not.toHaveTextContent(/2014|Qualiopi|2 000 formés|taux de réussite/i);
  const proof = document.getElementById("agrements")!;
  expect(proof).toHaveTextContent("Drop Academy");
  expect(proof).toHaveTextContent("23/005");
  expect(proof).toHaveTextContent("23/006");
  expect(proof.querySelectorAll('a[href^="https://www.hauts-de-seine.gouv.fr/"][href*=".pdf"]')).toHaveLength(4);
  expect(page.getByText(/Vérifier dans l’Annuaire/)).toHaveAttribute("href", directory);
  expect(schoolSchema().mainEntity).toMatchObject({
    legalName: "DROP ACADEMY", identifier: { value: "94856480200023" }, sameAs: directory,
  });
  expect(page.getByText(libelleAvisGoogle).closest("a")).toHaveAttribute("href", urlAvisGoogle);
  expect(document.querySelector("#avis time")).toHaveAttribute("datetime");
});

it("propose les neuf photos sans téléchargement initial des grands formats", () => {
  school();
  const links = Array.from(document.querySelectorAll<HTMLAnchorElement>("#photos a[data-photo]"));
  expect(new Set(links.map(link => link.href)).size).toBe(9);
  for (const link of links) {
    const img = link.querySelector("img")!;
    expect(img).toHaveAttribute("loading", "lazy");
    expect(img.alt).not.toBe("");
    expect(img.src).not.toBe(link.href);
  }
  expect(document.querySelector("#photos dialog img")).not.toHaveAttribute("src");
});

it("sépare la visite du rappel et ne déduit aucun métier d’une ancienne campagne", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-29T10:00:00Z"));
  vi.stubEnv("VITE_CRM_LEADS_MODE", "simulate");
  const page = school();
  expect(activeProject(path, query)).toBeUndefined();
  expect(page.getByRole("link", { name: "Taxi" })).toHaveAttribute("href", "/formations/taxi?utm_source=lettre");
  expect(page.getByRole("link", { name: "Être rappelé" })).toHaveAttribute("href", "/?utm_source=lettre#rappel");
  const visit = page.getByRole("link", { name: "Planifier ma visite" });
  expect(visit).toHaveAttribute("href", "/?utm_source=lettre#visite");
  fireEvent.click(visit);
  const dialog = within(await screen.findByRole("dialog", { name: "Visiter l’école" }));
  expect(dialog.getByRole("combobox", { name: /Jour souhaité/ })).toBeVisible();
  expect(dialog.getAllByRole("combobox")).toHaveLength(2);
  expect(dialog.getByRole("button", { name: "Demander une visite" })).toBeVisible();
});
