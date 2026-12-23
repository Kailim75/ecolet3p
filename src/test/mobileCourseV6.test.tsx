import { MemoryRouter } from "react-router-dom";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import MobileStickyBar from "@/components/layout/MobileStickyBar";

const mocks = vi.hoisted(() => ({ leadMode: vi.fn(), info: vi.fn() }));
vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => true }));
vi.mock("@/components/preview52/InquiryForm", () => ({ leadMode: mocks.leadMode }));
vi.mock("sonner", () => ({ toast: { info: mocks.info } }));
vi.mock("@/lib/analytics", () => ({ analytics: {} }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

function visit(url: string, mode = "simulate") {
  mocks.leadMode.mockReturnValue(mode);
  render(<MemoryRouter initialEntries={[url]}><MobileStickyBar /></MemoryRouter>);
}

it.each([
  ["/formations/vtc?rythme=soiree", "?objectif=premiere-carte&metier=vtc&rythme=soir"],
  ["/formations/taxi/92?utm_source=google&email=prive", "?utm_source=google&objectif=premiere-carte&metier=taxi&departement=92"],
  ["/formations/continue-vmdtr", "?objectif=renouvellement&metier=vmdtr"],
  ["/passerelle-vtc-taxi?metier=taxi", "?objectif=passerelle&metier=taxi"],
  ["/formations/mobilite?departement=75", "?objectif=mobilite&metier=taxi&departement=75"],
  ["/services/location-vehicule-examen?metier=vtc", "?objectif=location&metier=vtc"],
  ["/services/location-vehicule-examen?metier=autre", ""],
])("conserve un rappel ciblé et simule les contacts sur %s", (path, params) => {
  visit(path);
  const links = screen.getAllByRole("link");
  expect(links).toHaveLength(1);
  expect(links[0]).toHaveAccessibleName("Être rappelé");
  expect(links[0]).toHaveAttribute("href", "/" + params + "#rappel");
  fireEvent.click(screen.getByRole("button", { name: "Appeler" }));
  fireEvent.click(screen.getByRole("button", { name: "WhatsApp" }));
  expect(mocks.info).toHaveBeenCalledTimes(2);
});

it("prépare un texte WhatsApp limité au métier et au secteur en mode réel", () => {
  visit("/formations/taxi/92?email=prive&gclid=q100", "live");
  expect(screen.getByRole("link", { name: "Appeler" })).toHaveAttribute("href", "tel:+33188750555");
  const href = screen.getByRole("link", { name: "WhatsApp" }).getAttribute("href")!;
  expect(decodeURIComponent(href)).toContain("formation initiale Taxi 92");
  expect(href).not.toMatch(/prive|gclid|q100/);
  expect(mocks.info).not.toHaveBeenCalled();
});

it("propose le même rappel sur les autres pages, sans métier supposé", () => {
  visit("/a-propos?utm_source=google");
  expect(screen.getByRole("link", { name: "Être rappelé" })).toHaveAttribute("href", "/?utm_source=google#rappel");
});

it.each([
  ["/formations/taxi?objectif=renouvellement", "?objectif=renouvellement&metier=taxi"],
  ["/renouvellement-carte-professionnelle?metier=vmdtr", "?objectif=renouvellement&metier=vmdtr"],
  ["/renouvellement-carte-professionnelle", ""],
  ["/formations/vtc?objectif=mobilite", "?objectif=premiere-carte&metier=vtc"],
])("suit l’objectif choisi dans l’adresse sur %s", (path, params) => {
  visit(path);
  expect(screen.getByRole("link", { name: "Être rappelé" })).toHaveAttribute("href", "/" + params + "#rappel");
});
