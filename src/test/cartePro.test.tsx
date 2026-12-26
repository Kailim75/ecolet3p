import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import type { ReactNode } from "react";
import MaCarteProfessionnelle from "@/pages/MaCarteProfessionnelle";
import { metierOf, piecesFor } from "@/lib/cartePro";

vi.mock("@/components/layout/Layout", () => ({ default: ({ children }: { children: ReactNode }) => <>{children}</> }));

const store = new Map<string, string>();
const mount = (url = "/ma-carte-professionnelle") => render(
  <HelmetProvider><MemoryRouter initialEntries={[url]}><MaCarteProfessionnelle /></MemoryRouter></HelmetProvider>,
);
const official = () => screen.getByRole("link", { name: /Ouvrir la démarche/ }).getAttribute("href");

beforeEach(() => {
  store.clear();
  vi.stubGlobal("localStorage", { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v) });
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe("Guide carte professionnelle", () => {
  it("demande le secourisme pour le taxi seulement et les pièces de l'hébergeant si besoin", () => {
    const ids = (m: "vtc" | "taxi", hosted: boolean) => piecesFor(m, hosted).map((p) => p.id);
    expect(ids("vtc", false)).not.toContain("psc1");
    expect(ids("taxi", false)).toContain("psc1");
    expect(ids("vtc", true)).toHaveLength(ids("vtc", false).length + 3);
  });

  it.each([["VTC Complète", "vtc"], ["TAXI Mobilité", "taxi"], ["VMDTR Complète", null]])("reconnaît %s", (type, metier) => {
    expect(metierOf(type)).toBe(metier);
  });

  it("ouvre la démarche officielle du métier choisi", () => {
    mount("/ma-carte-professionnelle?metier=taxi");
    expect(official()).toBe("https://demarche.numerique.gouv.fr/commencer/demande-de-carte-pro-de-taxi-examen");
    fireEvent.click(screen.getByRole("button", { name: "VTC" }));
    expect(official()).toBe("https://demarche.numerique.gouv.fr/commencer/demande-de-carte-pro-de-vtc-examen");
  });

  it("suit les documents prêts et les retrouve à la visite suivante", () => {
    mount();
    fireEvent.click(screen.getByRole("button", { name: /Permis de conduire/ }));
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("1");
    cleanup();
    mount();
    expect(screen.getByRole("button", { name: /Permis de conduire/ }).getAttribute("aria-pressed")).toBe("true");
  });

  it("présente les deux façons de se connecter", () => {
    mount();
    expect(screen.getByText(/S'identifier avec FranceConnect/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: "En créant un compte" }));
    expect(screen.getByText(/Entrez votre e-mail et un mot de passe/)).toBeTruthy();
  });

  it("reste utilisable avec un enregistrement illisible", () => {
    store.set("t3p-carte-pro", "{abîmé");
    mount();
    expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("0");
  });
});
