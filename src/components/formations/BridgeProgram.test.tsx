import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { renderToString } from "react-dom/server";
import { afterEach, expect, it, vi } from "vitest";
import programmes from "@/data/programmesInitiaux.json";
import BridgeProgram from "./BridgeProgram";

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

it.each([
  ["vtc", 7, "F(V)", "G(V)", "sur réservation"],
  ["taxi", 14, "F(T)", "G(T)", "le taximètre pour facturer"],
  ["vmdtr", 7, "F(M)", "G(M)", "un passager et de ses bagages"],
] as const)("présente uniquement les épreuves de la passerelle vers %s", (job, hours, f, g, situation) => {
  vi.stubGlobal("innerWidth", 390);
  render(<BridgeProgram job={job} />);
  const course = programmes[job];
  const program = screen.getByRole("region", { name: /Programme de la passerelle/ });
  expect(program).toHaveAttribute("id", "programme");
  expect(program).toHaveAttribute("tabindex", "-1");
  expect(program).toHaveTextContent(hours + " h de formation en salle");
  expect(program).toHaveTextContent(course.objectif);
  expect(screen.getByText(/L’école évalue vos acquis par des quiz/)).toBeVisible();
  expect(program).toHaveTextContent("fiches et des examens blancs");
  expect(program).toHaveTextContent(job === "vmdtr" ? "Permis A" : "Permis B");
  expect(!!screen.queryByText("attestation de premiers secours")).toBe(job === "taxi");
  const group = screen.getByRole("group", { name: "2 modules spécifiques " + course.label });
  expect(within(group).getAllByRole("heading", { level: 3 })).toHaveLength(2);
  for (const { title } of programmes.common) expect(screen.queryByText(title)).toBeNull();
  for (const { title, topics } of course.modules) {
    const topic = within(group).getByText(topics[0]);
    expect(topic).not.toBeVisible();
    fireEvent.click(within(group).getByText(title).closest("summary")!);
    expect(topic).toBeVisible();
  }
  for (const label of ["10/20 de moyenne", "6/20 à chacune", "12/20"]) expect(screen.getByText(label)).toBeVisible();
  fireEvent.click(screen.getByText("Détail des écrits").closest("summary")!);
  const written = screen.getAllByRole("term");
  expect(written).toHaveLength(2);
  expect(written[0]).toHaveTextContent(f);
  expect(written[1]).toHaveTextContent(g);
  expect(screen.getAllByRole("definition")[0]).toHaveTextContent(job === "taxi" ? "20 min" : "30 min");
  if (job === "vmdtr") expect(written[1]).toHaveTextContent("Prise en charge du passager");
  fireEvent.click(screen.getByText("Mise en situation").closest("summary")!);
  expect(screen.getByText("au moins 20 minutes")).toBeVisible();
  expect(program).toHaveTextContent(situation);
  expect(screen.getByRole("link", { name: /Épreuves écrites/ })).toHaveAttribute("href", course.source);
  expect(screen.getByRole("link", { name: /Épreuve pratique/ })).toHaveAttribute("href", course.pratique);

  cleanup();
  vi.stubGlobal("innerWidth", 768);
  render(<BridgeProgram job={job} />);
  for (const { topics } of course.modules) expect(screen.getByText(topics[0])).toBeVisible();
  expect(screen.getByText(f)).toBeVisible();
  expect(screen.getByText(g)).toBeVisible();
  expect(screen.getByText("au moins 20 minutes")).toBeVisible();

  const html = renderToString(<BridgeProgram job={job} />);
  expect(html).toContain("<summary>");
  expect(html).toContain(course.modules[0].topics[0]);
  expect(html).toContain(situation);
});
