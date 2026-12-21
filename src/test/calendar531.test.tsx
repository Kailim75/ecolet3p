import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import CalendrierExamens from "@/pages/CalendrierExamens";
import NextCMASessionBanner from "@/components/formations/NextCMASessionBanner";
import { exams } from "@/components/preview52/schedule";
import { convocations, pratiqueParSession } from "@/data/cma2027";
import { DEPARTEMENTS_IDF } from "@/data/departementsIdfData";
import { formationsInitiales } from "@/data/offreCatalogueData";

vi.mock("@/components/layout/Layout", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/components/seo/DynamicSEOHead", () => ({ default: () => null }));
vi.mock("@/components/formations/CMAConditionsSection", () => ({ default: () => null }));

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

it("bascule les deux pages à midi à Paris même si elles sont restées ouvertes", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2027-01-22T10:59:59Z"));
  render(<MemoryRouter><CalendrierExamens /><NextCMASessionBanner /></MemoryRouter>);
  expect(screen.getByText("Écrit CMA à partir du 23 février 2027")).toBeInTheDocument();
  expect(screen.getAllByText("Inscriptions closes depuis le")).toHaveLength(1);
  act(() => vi.advanceTimersByTime(1000));
  expect(screen.getAllByText("Inscriptions closes depuis le")).toHaveLength(2);
  expect(screen.getByText("Écrit CMA à partir du 30 mars 2027")).toBeInTheDocument();
});

it("affiche les deux barèmes et sépare les clôtures pratiques par département", () => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-21T09:00:00Z"));
  render(<MemoryRouter><CalendrierExamens /></MemoryRouter>);
  for (const montant of [241, 168, 118, 246, 171, 120]) expect(screen.getByText(montant + " €")).toBeInTheDocument();
  const session = screen.getByRole("combobox", { name: /Session de l’écrit/ });
  const department = screen.getByRole("combobox", { name: /Département d’examen/ });
  fireEvent.change(session, { target: { value: "2027-02" } });
  fireEvent.change(department, { target: { value: "92" } });
  expect(screen.getByRole("status")).toHaveTextContent("5 – 30 avril 2027");
  expect(screen.getByRole("status")).toHaveTextContent("26 mars 2027 à 12 h");
  fireEvent.change(department, { target: { value: "77" } });
  expect(screen.getByRole("status")).toHaveTextContent("19 – 30 avril 2027");
  expect(screen.getByRole("status")).toHaveTextContent("2 avril 2027 à 12 h");
  fireEvent.change(session, { target: { value: "" } });
  expect(screen.getByRole("status")).not.toHaveTextContent("19 – 30 avril");
});

it("couvre les 9 écrits et 8 départements avec des délais distincts des sessions de cours", () => {
  expect(exams).toHaveLength(9);
  expect(exams[8]).toEqual({ written: "2027-11-16", cutoff: "2027-10-15" });
  expect(DEPARTEMENTS_IDF).toHaveLength(8);
  for (const { written } of exams) {
    const mois = written.slice(0, 7);
    expect(convocations[mois]).toBeTruthy();
    for (const { code } of DEPARTEMENTS_IDF) {
      const [period, cutoff] = pratiqueParSession[mois][code];
      expect(period).toBeTruthy();
      expect(new Date(cutoff).getTime()).toBeGreaterThan(new Date(written).getTime());
    }
  }
  for (const offre of formationsInitiales) {
    expect(offre.duration).toContain(offre.format === "journee" ? "5 journées" : "10 soirées");
    expect(offre.price).toBe(990);
  }
});
