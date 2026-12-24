import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import CatalogueCard from "@/components/formations/CatalogueCard";
import CataloguePrices from "@/components/formations/CataloguePrices";
import { catalogueOffer } from "@/components/formations/catalogueOffer";
import { formationsInitiales, formationsMobilite, formationsPasserelles } from "@/data/offreCatalogueData";

vi.mock("@/components/formations/AlmaPaymentButton", () => ({ default: () => null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

afterEach(cleanup);

it.each([
  ...formationsPasserelles,
  ...formationsMobilite.filter((f) => f.id.startsWith("mobilite-")),
  ...formationsInitiales,
])("garde le même choix dans le lien et la demande de $id", (offer) => {
  const register = vi.fn();
  render(
    <MemoryRouter>
      <CatalogueCard formation={offer} onRegister={register} />
    </MemoryRouter>,
  );
  const link = screen.getByRole("link");
  const url = new URL(link.getAttribute("href")!, "https://ecolet3p.fr");
  const project = catalogueOffer({ offerId: offer.id }).project!;
  // Le catalogue parle au candidat, tandis que le paiement conserve son intitulé exact.
  const label = project.job === "vmdtr"
    ? project.kind === "bridge" ? "Passerelle Moto-taxi" : "Formation Moto-taxi"
    : offer.title;
  expect(link).toHaveAccessibleName(expect.stringContaining(label));
  if (project.job === "vmdtr") {
    expect(screen.getByText(label)).toBeVisible();
    expect(offer.title).toContain("VMDTR");
  }
  if (project.kind === "mobility") {
    expect(url.pathname).toBe("/");
    expect(url.hash).toBe("#planning");
    expect(url.searchParams.get("objectif")).toBe("mobilite");
    expect(url.searchParams.get("departement")).toBe(project.sector);
    expect(url.searchParams.get("metier")).toBe("taxi");
  } else if (project.kind === "bridge") {
    expect(url.pathname).toBe("/passerelle-vtc-taxi");
    expect(url.searchParams.get("metier")).toBe(project.job);
  } else {
    expect(url.pathname).toBe("/formations/" + project.job);
    expect(url.searchParams.get("rythme")).toBe(project.format === "day" ? "journee" : "soiree");
  }
  fireEvent.click(screen.getByRole("button", { name: "Demander une place" }));
  expect(register).toHaveBeenCalledWith(offer);
});

it("conserve l’échéance mobile sous le tarif et la même échéance sur ordinateur", () => {
  render(
    <MemoryRouter>
      <CataloguePrices />
    </MemoryRouter>,
  );
  const table = screen.getByRole("table", { name: "Comparatif des tarifs" });
  expect(table).toHaveAccessibleDescription(/sous réserve d’acceptation par Alma/);
  const rows = within(table).getAllByRole("row").slice(1);
  expect(rows).toHaveLength(10);
  for (const row of rows) {
    const [, price, instalment] = within(row).getAllByRole("cell");
    const amount = Number(price.querySelector("span")!.textContent!.replace(/[^0-9]/g, ""));
    const expected = (amount / 4).toFixed(2).replace(".", ",") + " €";
    expect(price).not.toHaveClass("hidden");
    const mobile = within(price).getByText("4 × " + expected);
    expect(mobile).toHaveClass("md:hidden");
    expect(mobile).not.toHaveClass("hidden");
    expect(instalment).toHaveTextContent(expected + "/mois");
    expect(instalment).toHaveClass("md:table-cell");
  }
  expect(within(table).getByRole("row", { name: /Renouvellement Taxi / })).toHaveTextContent("250 €");
});
