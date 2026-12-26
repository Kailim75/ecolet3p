import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import InitialProgram from "./InitialProgram";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each([
  ["vtc", "Statut VTC", "F(V)", "G(V)", "LEGIARTI000049335667"],
  ["taxi", "Repérage des gares, des aéroports et des lieux d’intérêt", "F(T)", "G(T)", "LEGIARTI000049335667"],
  ["vmdtr", "Réservation préalable et interdiction de la maraude", "F(M)", "G(M)", "LEGIARTI000049335664"],
] as const)("relie les sept matières aux bonnes épreuves de la première carte %s", (job, topic, f, g, source) => {
  vi.stubGlobal("innerWidth", 390);
  const { container } = render(<InitialProgram job={job} />);
  const program = container.querySelector("#programme")!;
  expect(program).toHaveAttribute("tabindex", "-1");
  expect(program).toHaveTextContent("41 h au total");
  expect(program).toHaveTextContent("35 h de cours, 2 h de conduite et 4 h d’examen blanc");
  expect(program).toHaveTextContent("10 soirées de 18 h à 21 h 30");
  if (job === "vtc") expect(program).toHaveTextContent("représentent 30 h de cours");
  for (const [label, count] of [[/5 modules communs/, 5], [/2 modules spécifiques/, 2]] as const) {
    const group = screen.getByRole("group", { name: label });
    expect(within(group).getAllByRole("heading", { level: 3 })).toHaveLength(count);
  }
  expect(screen.getByText("Conditions d'accès")).toBeVisible();
  expect(screen.getByText(/Conditions d.admissibilité aux épreuves écrites/)).toBeVisible();
  expect(screen.getByRole("link", { name: /épreuves écrites .*Légifrance/ }).getAttribute("href")).toContain(source);
  const subject = screen.getByText(topic);
  expect(subject).not.toBeVisible();
  fireEvent.click(subject.closest("details")!.querySelector("summary")!);
  expect(subject).toBeVisible();
  expect(screen.getByText(/Tronc commun — 5 épreuves/).closest("details")).not.toHaveAttribute("open");
  expect(program).toHaveTextContent(f);
  expect(program).toHaveTextContent(g);
  expect(program).toHaveTextContent("au moins 20 minutes");
  expect(program).not.toHaveTextContent("45 minutes maximum");
  expect(!!screen.queryByText("attestation de premiers secours")).toBe(job === "taxi");

  cleanup();
  vi.stubGlobal("innerWidth", 768);
  render(<InitialProgram job={job} />);
  expect(screen.getByText(topic)).toBeVisible();
  expect(screen.getByText(/Tronc commun — 5 épreuves/).closest("details")).toBeNull();

  const html = renderToString(<InitialProgram job={job} />);
  expect(html).toContain(topic);
  expect(html).toContain("<summary>");
  expect(html).toContain(source);
});
