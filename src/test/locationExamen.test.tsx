import { afterEach, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import LocationVehiculeExamen from "@/pages/LocationVehiculeExamen";
import { activeProject, legacyRentalLink } from "@/components/formations/courseLinks";
import { rentalPath, rentalPrice, rentalSchema, rentalJobs } from "@/data/rentals";
import { jobs } from "@/components/preview52/types";
import pages from "@/data/seoPages.json";

vi.mock("@/components/seo/DynamicSEOHead", () => ({ default: () => null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

afterEach(cleanup);

it.each(rentalJobs)("conserve le choix %s du titre jusqu’au formulaire même si le lien indique un autre métier", async job => {
  const path = rentalPath(job);
  const search = "?metier=" + (job === "taxi" ? "vtc" : "taxi") + "&objectif=renouvellement&utm_source=google&nom=prive";
  expect(activeProject(path, search)).toEqual({ job, kind: "rental" });
  expect(legacyRentalLink(path, search, "")).toBeUndefined();
  render(<MemoryRouter initialEntries={[path + search]}><LocationVehiculeExamen /></MemoryRouter>);
  const main = within(screen.getByRole("main"));
  expect(main.getByRole("heading", { level: 1 })).toHaveTextContent(pages[path].h1);
  expect(main.queryByText(/Premium/)).toBeNull();
  expect(main.getByRole("link", { name: /Changer de véhicule/ })).toHaveAttribute("href", rentalPath() + "?utm_source=google#vehicules");
  expect(main.getByRole("link", { name: /Demander un devis/ })).toHaveAttribute("href",
    "/contact?projet=pratique-en-ligne&metier=" + job + "&utm_source=google#formulaire");
  expect(main.getByRole("link", { name: "Être rappelé" })).toHaveAttribute("href",
    "/?utm_source=google&objectif=location&metier=" + job + "#rappel");
  expect(rentalSchema(job)["@graph"][0]).toMatchObject({
    "@type": "Service", offers: { price: rentalPrice[job], priceCurrency: "EUR", url: "https://ecolet3p.fr" + path },
  });
  fireEvent.click(main.getByRole("button", { name: /Vérifier la disponibilité/ }));
  expect(await screen.findByRole("dialog")).toHaveTextContent("Location candidat libre " + jobs[job] + " · " + rentalPrice[job] + " €");
});

it.each(rentalJobs)("reprend un ancien lien %s et écarte les données privées", job => {
  const query = "?metier=" + job + "&email=prive&gclid=Ad100";
  expect(legacyRentalLink(rentalPath() + "/", query, "#programme")).toEqual(rentalPath(job) + "?gclid=Ad100#programme");
  expect(legacyRentalLink(rentalPath(), query, "#email=prive")).toEqual(rentalPath(job) + "?gclid=Ad100");
});

it("propose trois véhicules et un rappel général sans métier connu", () => {
  const search = "?metier=inconnu&objectif=mobilite";
  expect(activeProject(rentalPath(), search)).toBeUndefined();
  expect(legacyRentalLink(rentalPath(), search, "")).toBeUndefined();
  render(<MemoryRouter initialEntries={[rentalPath() + search]}><LocationVehiculeExamen /></MemoryRouter>);
  const choices = within(screen.getByRole("navigation", { name: "Quel examen passez-vous ?" }));
  expect(choices.getAllByRole("link").map(a => a.getAttribute("href"))).toEqual(rentalJobs.map(rentalPath));
  expect(screen.queryByRole("dialog")).toBeNull();
});
