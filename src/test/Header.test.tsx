import { describe, it, expect } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter, Routes, Route, useLocation } from "react-router-dom";
import Header from "@/components/layout/Header";

const show = (url = "/a-propos") => render(<MemoryRouter initialEntries={[url]}><Header /></MemoryRouter>);
const href = (name: string, scope: Pick<typeof screen, "getAllByRole"> = screen) =>
  scope.getAllByRole("link", { name })[0].getAttribute("href");

describe("Header", () => {
  it("laisse le sous-menu ouvert au premier clic après survol et le referme au deuxième", () => {
    show();
    const nav = within(screen.getByRole("navigation", { name: "Navigation principale" }));
    const more = nav.getByRole("button", { name: "Plus" });
    fireEvent.mouseEnter(more);
    expect(more).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(more, { detail: 1 });
    expect(more).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(more, { detail: 1 });
    expect(more).toHaveAttribute("aria-expanded", "false");
  });

  it("ferme le menu mobile avec Échap depuis Plus et rétablit le focus", () => {
    show();
    const toggle = screen.getByRole("button", { name: "Ouvrir le menu" });
    fireEvent.click(toggle);
    const more = within(screen.getByRole("navigation", { name: "Menu" })).getByRole("button", { name: "Plus" });
    fireEvent.click(more);
    more.focus();
    fireEvent.keyDown(more, { key: "Escape" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    expect(toggle).toHaveFocus();
  });

  it("conserve le menu si la fiche réaffiche la même adresse au premier clic", () => {
    function Initial() {
      const location = useLocation();
      return <Routes location={{ ...location }}><Route path="*" element={<Header />} /></Routes>;
    }
    const route = () => <MemoryRouter initialEntries={["/formations/vtc"]}><Initial /></MemoryRouter>;
    const { rerender } = render(route());
    const nav = within(screen.getByRole("navigation", { name: "Navigation principale" }));
    const more = nav.getByRole("button", { name: "Plus" });
    fireEvent.mouseEnter(more);
    rerender(route());
    expect(more).toHaveAttribute("aria-expanded", "true");
    fireEvent.click(more, { detail: 1 });
    expect(more).toHaveAttribute("aria-expanded", "true");
  });

  it("renders the logo link to home", () => {
    show();
    expect(screen.getAllByRole("link").some((a) => a.getAttribute("href") === "/")).toBe(true);
  });

  it("renders the phone number", () => {
    show();
    expect(screen.getAllByText(/01 88 75 05 55/, { ignore: "[hidden] *" }).length).toBeGreaterThanOrEqual(1);
  });

  it("propose les mêmes accès directs dans le menu mobile", () => {
    show();
    const menu = within(document.getElementById("menu-mobile")!);
    const names = ["Passerelle", "Mobilité Taxi", "Location examen", "Préparation en ligne", "Contact"];
    for (const name of names) expect(menu.getByRole("link", { name, hidden: true })).toBeInTheDocument();
    for (const group of ["Première carte", "Renouvellement"])
      for (const job of ["VTC", "Taxi", "Moto-taxi"])
        expect(menu.getByRole("link", { name: group + " " + job, hidden: true })).toBeInTheDocument();
    expect(menu.getByRole("link", { name: "Renouvellement Taxi", hidden: true })).toHaveAttribute("href", "/formations/continue-taxi");
  });

  it("garde le même bouton principal et le projet de la page", () => {
    show("/formations/continue-taxi?utm_source=google&email=prive");
    const cta = screen.getAllByRole("link", { name: "Être rappelé", hidden: true });
    for (const link of cta)
      expect(link).toHaveAttribute("href", "/?utm_source=google&objectif=renouvellement&metier=taxi#rappel");
    expect(screen.queryByText(/Prendre RDV/)).toBeNull();
  });

  it("ne suppose aucun métier sur une page générale et conserve la campagne", () => {
    show("/a-propos?utm_campaign=hiver&telephone=0600000000");
    expect(href("Être rappelé")).toBe("/?utm_campaign=hiver#rappel");
    const nav = within(screen.getByRole("navigation", { name: "Navigation principale" }));
    expect(href("Contact", nav)).toBe("/contact?utm_campaign=hiver");
  });
});
