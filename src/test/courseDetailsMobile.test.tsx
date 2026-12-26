import type { ReactNode } from "react";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import FormationTaxi from "@/pages/FormationTaxi";
import FormationVTC from "@/pages/FormationVTC";
import FormationVMDTR from "@/pages/FormationVMDTR";

vi.mock("@/components/layout/Layout", () => ({ default: ({ children }: { children: ReactNode }) => children }));
vi.mock("@/components/seo/DynamicSEOHead", () => ({
  default: () => null, useDynamicH1: (_path: string, heading: string) => heading,
}));
vi.mock("@/hooks/usePublicSchedule", () => ({ usePublicSchedule: () => ({ status: "ready", rows: [], onRetry: vi.fn() }) }));
vi.mock("@/components/formations/NextCMASessionBanner", () => ({ default: () => null }));
vi.mock("@/components/formations/StepPreRegistrationForm", () => ({ default: () => null }));
vi.mock("@/components/formations/AlmaPaymentButton", () => ({ default: () => null }));
vi.mock("@/components/formations/PricingPaymentBlock", () => ({ default: () => null }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: {} }));

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each([
  ["VTC", FormationVTC, "Statut VTC", /^Le cadre réglementaire/],
  ["Taxi", FormationTaxi, "Repérage des gares, des aéroports et des lieux d’intérêt", "Carte professionnelle et licence de taxi"],
  ["VMDTR", FormationVMDTR, "Réservation préalable et interdiction de la maraude", "La réservation en moto-taxi"],
] as const)("permet de déplier les détails %s sans masquer le prix, les dates ni les prérequis", (_, Page, topic, guideTitle) => {
  vi.stubGlobal("innerWidth", 390);
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  render(<MemoryRouter><Page /></MemoryRouter>);

  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(/990 €.*596 €/);
  expect(screen.getByText("Aucune session publiée pour le moment.")).toBeVisible();
  expect(screen.getByText("Conditions d'accès")).toBeVisible();
  expect(screen.getByText(/Les nouveaux frais d.examen CMA/)).toBeVisible();
  expect(screen.getByText(/Conditions d.admissibilité aux épreuves écrites/).closest("details")).toBeNull();

  const subject = screen.getByText(topic);
  expect(subject).not.toBeVisible();
  const panel = subject.closest("details")!;
  fireEvent.click(panel.querySelector("summary")!);
  expect(subject).toBeVisible();
  expect(screen.getByText(/Tronc commun — 5 épreuves/).closest("details")).not.toHaveAttribute("open");
  const guide = screen.getByText(guideTitle).closest("details")!;
  expect(guide.querySelector("p")).not.toBeVisible();
  fireEvent.click(guide.querySelector("summary")!);
  expect(guide.querySelector("p")).toBeVisible();
  expect(subject).toBeVisible();

  cleanup();
  vi.stubGlobal("innerWidth", 768);
  render(<MemoryRouter><Page /></MemoryRouter>);
  expect(screen.getByText(topic)).toBeVisible();
  expect(screen.getByText(guideTitle).closest("details")).toBeNull();
  expect(screen.getByText(/Tronc commun — 5 épreuves/).closest("details")).toBeNull();
});
