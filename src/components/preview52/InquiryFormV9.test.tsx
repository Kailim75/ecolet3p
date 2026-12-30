import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { fetchPublicSessions } from "@/lib/publicSessions";
import InquiryForm, { type InquiryDraft } from "./InquiryForm";
import type { Inquiry, Selection } from "./types";

const { insert, conversion, start, step2, submission } = vi.hoisted(() => ({
  insert: vi.fn(), conversion: vi.fn(), start: vi.fn(), step2: vi.fn(), submission: vi.fn(),
}));
vi.mock("@/lib/sitePreview", () => ({ siteLeadMode: () => "live" }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }) } }));
vi.mock("@/lib/trackConversion", () => ({ trackLeadConversion: conversion }));
vi.mock("@/lib/analytics", () => ({
  analytics: { trackPreRegistrationStart: start, trackPreRegistrationStep2: step2, trackFormSubmission: submission },
}));
vi.mock("@/lib/publicSessions", async (original) => ({
  ...(await original<typeof import("@/lib/publicSessions")>()),
  fetchPublicSessions: vi.fn(),
}));

const selection: Selection = {
  project: { job: "taxi", kind: "renew" },
  registered: false,
  row: {
    id: "session-test", start_date: "2027-02-08", end_date: "2027-02-09", start_time: "09:30", end_time: "16:30",
    max_participants: 12, current_participants: 1, price_override: null, location: "Montrouge",
    web_mode: null, web_schedule: null, web_title: null,
    formations: { title: "FCO Taxi", category: "continue-taxi", price: 250 },
  },
};
const contact = { Nom: "Martin", Prénom: "Camille", Téléphone: "0639980001", "Adresse e-mail": "test@example.com" };
const address = { "Adresse postale": "12 rue des Essais", "Code postal": "01230", Ville: "Ville fictive" };
const card = "Numéro de carte professionnelle";
const field = (name: string) => screen.getByRole("textbox", { name });
const button = (name: string) => screen.getByRole("button", { name });
function fill(values: Record<string, string>) {
  for (const [name, value] of Object.entries(values)) fireEvent.change(field(name), { target: { value } });
}
function open(request: Inquiry = { type: "place", selection }, draftRef?: { current: InquiryDraft | null }) {
  return render(<InquiryForm request={request} draftRef={draftRef} onDone={vi.fn()} onChangeChoice={vi.fn()} onRefresh={vi.fn()} />);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-19T13:00Z"));
  vi.stubGlobal("innerWidth", 390);
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Réseau interdit")));
  vi.mocked(fetchPublicSessions).mockResolvedValue([selection.row]);
  insert.mockResolvedValue({ error: null });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("valide les étapes, garde le créneau et la saisie au retour, puis enregistre une seule fois", async () => {
  open();
  expect(screen.getByText("Étape 1 sur 2 · Vos coordonnées")).toBeVisible();
  expect(screen.getAllByRole("textbox").map((el) => el.getAttribute("name")))
    .toEqual(["lastName", "firstName", "phone", "email"]);
  expect(screen.queryByRole("button", { name: "Demander une place" })).toBeNull();
  expect(document.body).toHaveTextContent(/8 au 9 février/);
  fill({ ...contact, Téléphone: "0612" });
  fireEvent.click(button("Continuer"));
  expect(field("Téléphone")).toHaveFocus();
  expect(step2).not.toHaveBeenCalled();
  fill({ Téléphone: contact.Téléphone });
  fireEvent.submit(button("Continuer").closest("form")!);
  expect(screen.getByText(/Étape 2 sur 2/)).toBeVisible();
  expect(step2).toHaveBeenCalledExactlyOnceWith("Demander une place · Renouvellement · Taxi - V6");
  expect(field("Adresse postale")).toHaveFocus();
  expect(document.body).toHaveTextContent(/8 au 9 février/);
  expect(screen.queryByLabelText("Nom")).toBeNull();
  fill(address);
  fireEvent.click(button("Demander une place"));
  expect(field(card)).toHaveFocus();
  fill({ [card]: "075AB000123" });
  fireEvent.click(button("Retour"));
  expect(field("Nom")).toHaveFocus();
  expect(field("Téléphone")).toHaveValue(contact.Téléphone);
  fill({ Prénom: "Lou" });
  fireEvent.click(button("Continuer"));
  expect(field("Code postal")).toHaveValue("01230");
  expect(field(card)).toHaveValue("075AB000123");
  expect(start).toHaveBeenCalledOnce();
  expect(step2).toHaveBeenCalledOnce();
  for (const effect of [fetchPublicSessions, insert, conversion, submission]) expect(effect).not.toHaveBeenCalled();

  const submit = button("Demander une place");
  fireEvent.click(submit);
  expect(submit).toBeDisabled();
  expect(button("Retour")).toBeDisabled();
  fireEvent.submit(submit.closest("form")!);
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(fetchPublicSessions).toHaveBeenCalledExactlyOnceWith({ id: selection.row.id });
  expect(insert).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({
    first_name: "Lou", session_id: selection.row.id, message: expect.stringContaining("075AB000123"),
  }));
  expect(conversion).toHaveBeenCalledOnce();
  expect(submission).toHaveBeenCalledOnce();
});

it("ne recompte pas la deuxième étape après modification du créneau du même projet", () => {
  const draft = { current: null };
  const first = open({ type: "place", selection }, draft);
  fill(contact);
  fireEvent.click(button("Continuer"));
  fireEvent.click(button("Modifier"));
  first.unmount();
  const other = { ...selection, row: { ...selection.row, id: "autre-session" } };
  open({ type: "place", selection: other }, draft);
  expect(field("Téléphone")).toHaveValue(contact.Téléphone);
  fireEvent.click(button("Continuer"));
  expect(field("Adresse postale")).toBeVisible();
  expect(step2).toHaveBeenCalledOnce();
  for (const effect of [fetchPublicSessions, insert, conversion, submission]) expect(effect).not.toHaveBeenCalled();
});

it("bloque une place devenue indisponible et conserve les coordonnées pour un conseil", async () => {
  vi.mocked(fetchPublicSessions).mockResolvedValueOnce([]);
  open();
  fill(contact);
  fireEvent.click(button("Continuer"));
  fill({ ...address, [card]: "075AB000123" });
  fireEvent.click(button("Demander une place"));
  expect(await screen.findByRole("alert")).toHaveTextContent(/plus disponible/);
  fireEvent.click(button("Demander un rappel général"));
  expect(field("Téléphone")).toHaveValue(contact.Téléphone);
  expect(screen.getAllByRole("textbox")).toHaveLength(4);
  expect(button("Demander conseil")).toBeVisible();
  expect(insert).not.toHaveBeenCalled();
  expect(conversion).not.toHaveBeenCalled();
});

it("garde le secteur Taxi facultatif de la deuxième étape jusqu’à la demande en ligne", async () => {
  open({ type: "online", project: { job: "taxi", kind: "initial", format: "online" } });
  expect(screen.queryByLabelText(/Secteur Taxi/)).toBeNull();
  fill(contact);
  fireEvent.click(button("Continuer"));
  fill(address);
  fireEvent.change(screen.getByLabelText(/Secteur Taxi/), { target: { value: "75" } });
  fireEvent.click(button("Retour"));
  fireEvent.click(button("Continuer"));
  expect(screen.getByLabelText(/Secteur Taxi/)).toHaveValue("75");
  expect(insert).not.toHaveBeenCalled();
  fireEvent.click(button("Préparer mon inscription"));
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(insert.mock.calls[0][0].message).toContain("Secteur Taxi 75");
  expect(fetchPublicSessions).not.toHaveBeenCalled();
});

it("reprend les champs modifiés après rotation sans imposer de carte pour une première inscription", () => {
  const viewport = new EventTarget();
  vi.stubGlobal("matchMedia", () => viewport);
  open({ type: "online", project: { job: "vtc", kind: "initial", format: "online" } });
  fill(contact);
  fireEvent.click(button("Continuer"));
  expect(screen.getAllByRole("textbox")).toHaveLength(3);
  fill(address);
  vi.stubGlobal("innerWidth", 1024);
  act(() => { viewport.dispatchEvent(new Event("change")); });
  expect(screen.getAllByRole("textbox")).toHaveLength(7);
  expect(screen.queryByText(/Étape/)).toBeNull();
  fill({ Téléphone: "" });
  vi.stubGlobal("innerWidth", 390);
  act(() => { viewport.dispatchEvent(new Event("change")); });
  fireEvent.click(button("Préparer mon inscription"));
  expect(field("Téléphone")).toHaveFocus();
  expect(field("Téléphone")).toHaveAttribute("aria-invalid", "true");
  expect(insert).not.toHaveBeenCalled();
});
