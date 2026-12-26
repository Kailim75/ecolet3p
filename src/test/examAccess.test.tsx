import { describe, it, expect, afterEach, vi } from "vitest";
import {
  render,
  fireEvent,
  cleanup,
  screen,
  act,
} from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import Resultats from "@/pages/Resultats";
import type { ReactNode } from "react";
const { invoke, isSitePreview } = vi.hoisted(() => ({
  invoke: vi.fn(),
  isSitePreview: vi.fn(() => false),
}));
vi.mock("@/lib/sitePreview", () => ({ isSitePreview }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke } },
}));
vi.mock("@/components/layout/Layout", () => ({
  default: ({ children }: { children: ReactNode }) => <>{children}</>,
}));
const token = "9".repeat(64),
  accessCode = "abcd0123456789efabcd";
const valid = {
  status: "found",
  sessionToken: token,
  results: [
    {
      result: "admis",
      full_name: "FICTIF",
      exam_type: "VTC",
      subjects: [],
      dossier_number: "00001111",
      session_label: "Test",
      practicalExam: { exam_date: "2099-01-03" },
    },
  ],
};
const slot = {
  id: "01234567-aaaa-4444-bbbb-ffffffffffff",
  starts_at: "2099-01-02T10:00:00Z",
  duration_minutes: 40,
  location: "Ville",
  remaining: 1,
};
const fill = (selector: string, value: string) =>
  fireEvent.change(document.getElementById(selector)!, { target: { value } });
const inputValue = (selector: string) =>
  (document.getElementById(selector) as HTMLInputElement).value;
const mount = () =>
  render(
    <HelmetProvider>
      <MemoryRouter>
        <Resultats />
      </MemoryRouter>
    </HelmetProvider>,
  );
const submit = async (code = "ABcd-0123 4567-89eF-abcd") => {
  fill("dossier", "00001111PA");
  fill("birth", "01011990");
  fill("access-code", code);
  await act(async () => {
    fireEvent.submit(document.querySelector("form")!);
  });
};
const mockAuth = () =>
  invoke
    .mockResolvedValueOnce({ data: valid })
    .mockResolvedValueOnce({
      data: { status: "ok", slots: [slot], bookings: [], maxBookings: 1 },
    });
const isClosed = () => {
  expect(document.querySelector("article")).toBeNull();
  expect(inputValue("dossier")).toBe("");
  expect(inputValue("birth")).toBe("");
  expect(inputValue("access-code")).toBe("");
  expect(invoke).toHaveBeenLastCalledWith("driving-booking", {
    body: { action: "logout", sessionToken: token },
  });
};
afterEach(() => {
  cleanup();
  invoke.mockReset();
  isSitePreview.mockReturnValue(false);
  vi.useRealTimers();
});
describe("Résultats et conduite", () => {
  it("masque le code personnel et désactive la saisie assistée", () => {
    mount();
    const secret = screen.getByLabelText("Code confidentiel de l’école");
    expect(secret.getAttribute("type")).toBe("password");
    expect(secret.getAttribute("autocomplete")).toBe("off");
    expect(secret.getAttribute("autocorrect")).toBe("off");
    expect(secret.getAttribute("spellcheck")).toBe("false");
    expect(secret.hasAttribute("required")).toBe(true);
    expect(invoke).not.toHaveBeenCalled();
  });
  const askCode = () => act(async () => {
    fireEvent.click(screen.getByRole("button", { name: /Recevoir mon code/ }));
  });
  it("envoie le code par e-mail sans demander ni afficher d'adresse", async () => {
    mount();
    await askCode();
    expect(invoke).not.toHaveBeenCalled();
    expect(screen.getByText(/Remplissez d’abord/)).toBeTruthy();
    fill("dossier", "00001111PA");
    fill("birth", "01011990");
    invoke.mockResolvedValueOnce({ data: { status: "sent" } });
    await askCode();
    expect(invoke).toHaveBeenCalledWith("send-exam-code", {
      body: { dossierNumber: "00001111", birthDate: "1990-01-01" },
    });
    expect(screen.getByText(/Si ces informations correspondent/)).toBeTruthy();
    expect(inputValue("dossier")).not.toBe("");
  });
  it.each([
    [{ data: { status: "rate_limited" } }, /Trop de demandes/],
    [{ data: { status: "error" } }, /L’envoi est momentanément indisponible/],
    [{ error: true }, /L’envoi est momentanément indisponible/],
  ])("explique pourquoi le code ne part pas %#", async (res, text) => {
    mount();
    fill("dossier", "00001111");
    fill("birth", "01011990");
    invoke.mockResolvedValueOnce(res);
    await askCode();
    expect(screen.getByText(text)).toBeTruthy();
  });
  it("refuse un code mal formé avant la demande", async () => {
    mount();
    await submit("x".repeat(20));
    expect(invoke).not.toHaveBeenCalled();
    expect(screen.getByText(/Vérifiez votre numéro/)).toBeTruthy();
  });
  it.each([
    { error: true },
    { data: { ...valid, sessionToken: undefined } },
    { data: { ...valid, sessionToken: "bad" } },
    { data: { status: "error" } },
  ])("écarte les réponses sans session, sans repli %#", async (res) => {
    mount();
    invoke.mockResolvedValueOnce(res);
    await submit();
    expect(invoke).toHaveBeenCalledTimes(1);
    expect(invoke.mock.calls[0][0]).toBe("exam-results-v2");
    expect(screen.getByText(/momentanément indisponible/)).toBeTruthy();
    expect(document.querySelector("article")).toBeNull();
  });
  it.each([
    [{ ...valid.results[0], dossier_number: "00002222" }],
    [{ ...valid.results[0], dossier_number: undefined }],
    [valid.results[0], valid.results[0]],
  ].map(results => ({ results })))("ferme la session si le dossier rendu ne correspond pas exactement à la demande %#", async ({ results }) => {
    mount();
    invoke.mockResolvedValueOnce({ data: { ...valid, results } }).mockResolvedValueOnce({ data: { status: "ok" } });
    await submit();
    expect(document.querySelector("article")).toBeNull();
    expect(screen.queryByText(/FICTIF/)).toBeNull();
    expect(invoke).toHaveBeenCalledTimes(2);
    expect(invoke).toHaveBeenLastCalledWith("driving-booking", {
      body: { action: "logout", sessionToken: token },
    });
  });
  it.each([
    ["rate_limited", /Trop de tentatives/],
    ["not_found", /Accès impossible/],
  ])("rend le refus %s", async (status, message) => {
    mount();
    invoke.mockResolvedValueOnce({ data: { status } });
    await submit();
    expect(screen.getByText(message)).toBeTruthy();
    expect(inputValue("access-code")).toBe("");
  });
  it("ignore une panne réseau et réactive le formulaire", async () => {
    mount();
    invoke.mockRejectedValueOnce(new Error("interruption"));
    await submit();
    expect(screen.getByText(/momentanément indisponible/)).toBeTruthy();
    expect(invoke).toHaveBeenCalledTimes(1);
  });
  it("restreint les données envoyées par la conduite au jeton et aux choix", async () => {
    mount();
    mockAuth();
    await submit();
    expect(invoke.mock.calls[0]).toEqual([
      "exam-results-v2",
      {
        body: {
          dossierNumber: "00001111",
          birthDate: "1990-01-01",
          accessCode,
        },
      },
    ]);
    expect(invoke.mock.calls[1]).toEqual([
      "driving-booking",
      { body: { action: "list", sessionToken: token } },
    ]);
    expect(document.body.innerHTML.includes(token)).toBe(false);
    expect(JSON.stringify([localStorage, sessionStorage])).not.toContain(token);
    fireEvent.click(screen.getByRole("button", { name: /11:00/ }));
    fireEvent.click(screen.getByRole("checkbox"));
    fill("planner-phone", "0100000000");
    invoke.mockResolvedValueOnce({
      data: { status: "booked", bookings: [slot], slots: [] },
    });
    await act(async () => {
      fireEvent.click(
        screen.getByRole("button", { name: /Confirmer ma réservation/ }),
      );
    });
    expect(invoke.mock.calls[2]).toEqual([
      "driving-booking",
      {
        body: {
          action: "book",
          slotId: slot.id,
          phone: "0100000000",
          sessionToken: token,
        },
      },
    ]);
    expect(screen.getByText(/Votre séance est réservée/)).toBeTruthy();
  });
  it.each([
    ["admis", "Admis à l'examen", /attestation d'aptitude/],
    ["non_admis", "Non admis à l'épreuve pratique", /Télécharger mon résultat/],
  ])("affiche la décision pratique %s et son document, sans convocation ni réservation", async (outcome, title, link) => {
    mount();
    const practicalExam = { exam_date: "2026-12-01", convocationUrl: "https://test.invalid/convocation", outcome, resultDocumentUrl: "https://test.invalid/decision" };
    invoke.mockResolvedValueOnce({ data: { ...valid, results: [{ ...valid.results[0], practicalExam }] } });
    await submit();
    expect(screen.getByRole("heading", { name: title })).toBeTruthy();
    expect(screen.getByText(/l'épreuve pratique du 01\/12\/2026/)).toBeTruthy();
    expect(screen.getByRole("link", { name: link }).getAttribute("href")).toBe("https://test.invalid/decision");
    expect(screen.queryByText(/Télécharger ma convocation/)).toBeNull();
    expect(invoke).toHaveBeenCalledTimes(1);
  });
  it("affiche aussi la réussite de l’ancien serveur et bloque le choix d’une conduite", async () => {
    mount();
    const practicalExam = { exam_date: "2026-12-01", admitted: true, convocationUrl: "https://test.invalid/convocation" };
    invoke.mockResolvedValueOnce({ data: { ...valid, results: [{ ...valid.results[0], practicalExam }] } });
    await submit();
    expect(screen.getByRole("heading", { name: "Admis à l'examen" })).toBeVisible();
    expect(screen.queryByText(/Télécharger ma convocation/)).toBeNull();
    expect(invoke).toHaveBeenCalledTimes(1);
  });
  it.each([{ outcome: null }, {}, { admitted: false }, { outcome: null, admitted: true }])("n'annonce aucune décision pratique si elle n'est pas connue %#", async (decision) => {
    mount();
    invoke
      .mockResolvedValueOnce({ data: { ...valid, results: [{ ...valid.results[0], practicalExam: { exam_date: "2026-12-01", ...decision } }] } })
      .mockResolvedValueOnce({ data: { status: "ok", slots: [], bookings: [], maxBookings: 1 } });
    await submit();
    expect(screen.getByRole("heading", { name: "Admissible" })).toBeTruthy();
    expect(screen.queryByText(/pratique réussie|Non admis/)).toBeNull();
  });
  it("ferme localement même si la révocation réseau échoue", async () => {
    mount();
    mockAuth();
    await submit();
    invoke.mockRejectedValueOnce(new Error("offline"));
    fireEvent.click(screen.getByRole("button", { name: /Quitter/ }));
    isClosed();
  });
  it("efface à dix minutes", async () => {
    vi.useFakeTimers();
    mount();
    mockAuth();
    await submit();
    act(() => vi.advanceTimersByTime(599999));
    expect(screen.getByText(/FICTIF/)).toBeTruthy();
    act(() => vi.advanceTimersByTime(1));
    isClosed();
    expect(screen.getByText(/a pris fin/)).toBeTruthy();
  });
  it("ferme au retour sur un onglet dont l’échéance est passée", async () => {
    vi.useFakeTimers();
    mount();
    mockAuth();
    await submit();
    vi.setSystemTime(Date.now() + 610000);
    act(() => document.dispatchEvent(new Event("visibilitychange")));
    isClosed();
  });
  it("ferme quand la conduite signale un jeton révoqué", async () => {
    mount();
    invoke
      .mockResolvedValueOnce({ data: valid })
      .mockResolvedValueOnce({ data: { status: "not_found" } });
    await submit();
    isClosed();
  });
  it("oublie en quittant la page", async () => {
    mount();
    mockAuth();
    await submit();
    act(() => window.dispatchEvent(new Event("pagehide")));
    isClosed();
  });
  it("rejette une réponse tardive lors de la navigation", async () => {
    let release!: (value: unknown) => void;
    mount();
    invoke.mockReturnValueOnce(new Promise((resolve) => (release = resolve)));
    await submit();
    act(() => window.dispatchEvent(new Event("pagehide")));
    await act(async () => release({ data: valid }));
    isClosed();
    expect(invoke.mock.calls).toHaveLength(2);
  });
});


describe("Aperçu des résultats", () => {
  it("n'affiche aucune entrée de démonstration en production", () => {
    mount();
    expect(screen.queryByText(/dossier fictif/i)).toBeNull();
  });
  it("isole toute la consultation, la conduite et la fermeture du serveur", async () => {
    isSitePreview.mockReturnValue(true);
    mount();
    await submit();
    expect(document.querySelector("article")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: /Utiliser le dossier fictif/ }));
    await act(async () => fireEvent.click(screen.getByRole("button", {name: /Voir mon résultat/})));
    expect(screen.getByText(/Élève fictif/)).toBeTruthy();
    const examTime = screen.getByText("à 14 h 00", { selector: "time" });
    expect(examTime).toHaveAttribute("datetime", "14:00");
    expect(examTime).toHaveClass("whitespace-nowrap");
    fireEvent.click(screen.getByRole("button", { name: /\d+:00 –/ }));
    expect((document.getElementById("planner-phone") as HTMLInputElement).readOnly).toBe(true);
    fireEvent.click(screen.getByRole("checkbox"));
    await act(async () => fireEvent.click(screen.getByRole("button", {name: /Simuler la réservation/})));
    expect(screen.getByText(/Simulation terminée/)).toBeTruthy();
    fireEvent.click(screen.getByRole("button", { name: /Quitter/ }));
    expect(document.querySelector("article")).toBeNull();
    expect(invoke).not.toHaveBeenCalled();
  });
});
