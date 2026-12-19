import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import Campus from "./Campus";
import { jobs, type Job } from "./types";

function start(job: Job) {
  const handlers = { onOffer: vi.fn(), onQuote: vi.fn(), onRevision: vi.fn(), onGuarantee: vi.fn() };
  render(<Campus job={job} {...handlers} />);
  return handlers;
}
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
it.each(Object.keys(jobs) as Job[])("corrige les dix questions en %s sans demande d’inscription", (job) => {
  const actions = start(job);
  fireEvent.click(screen.getByRole("button", { name: "Essayer 10 questions" }));
  for (let index = 1; index <= 10; index++) {
    expect(screen.getByText("Essai " + index + " sur 10")).toBeInTheDocument();
    const question = screen.getByRole("heading", { level: 3 });
    const options = within(screen.getByRole("group", { name: question.textContent ?? "" }));
    fireEvent.click(options.getAllByRole("button")[0]);
    expect(screen.getByText(/Bonne réponse !|À revoir. Réponse attendue/)).toBeInTheDocument();
    fireEvent.click(
      screen.getByRole("button", { name: index === 10 ? "Voir le résultat" : "Question suivante" }),
    );
  }
  expect(screen.getByRole("heading", { name: /Votre résultat/ })).toHaveTextContent("/10");
  for (const action of Object.values(actions)) expect(action).not.toHaveBeenCalled();
});
it("termine le mini-examen après une minute, sans requête", () => {
  vi.useFakeTimers();
  start("vtc");
  fireEvent.click(screen.getByRole("button", { name: "Mini-examen" }));
  fireEvent.click(screen.getByRole("button", { name: "Commencer" }));
  act(() => vi.advanceTimersByTime(60000));
  expect(screen.getByRole("heading", { name: /Temps écoulé/ })).toHaveTextContent("0/2");
});
it("ne change le sujet du devis qu’à la demande de l’élève", () => {
  const actions = start("vtc");
  const subjects = within(screen.getByRole("group", { name: "Métier de démonstration" }));
  fireEvent.click(subjects.getByRole("button", { name: "Taxi" }));
  expect(actions.onQuote).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("button", { name: "Demander un devis pour la pratique" }));
  expect(actions.onQuote).toHaveBeenCalledWith("taxi");
  expect(actions.onOffer).not.toHaveBeenCalled();
});
