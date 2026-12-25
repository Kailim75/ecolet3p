import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import StepPreRegistrationForm from "@/components/formations/StepPreRegistrationForm";
import type { Job } from "@/components/preview52/types";
import { COOKIE_CONSENT_KEY } from "@/lib/cookieConsent";
import type { Database } from "@/integrations/supabase/types";

type Lead = Database["public"]["Tables"]["pre_registrations"]["Insert"];
const { insert, gtag } = vi.hoisted(() => ({
  insert: vi.fn<(lead: Lead) => Promise<{ error: null | { code: string } }>>(),
  gtag: vi.fn(),
}));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }) } }));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-29T10:00:00Z"));
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Réseau interdit")));
  vi.stubGlobal("gtag", gtag);
  vi.stubGlobal("dataLayer", []);
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ analytics: true, marketing: true }));
  vi.stubEnv("VITE_CRM_LEADS_MODE", "simulate");
  insert.mockResolvedValue({ error: null });
});

afterEach(() => {
  cleanup();
  expect(fetch).not.toHaveBeenCalled();
  localStorage.clear();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.resetAllMocks();
});

const change = (name: string, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
function open(job: Job, date = "2026-12-29", time = "11:01") {
  render(<StepPreRegistrationForm isOpen onClose={vi.fn()} service={{ type: "rental", job }} />);
  change("Date de l’examen", date);
  change("Heure de convocation", time);
  change("Centre d’examen", "Centre fictif");
  change("Nom", "ESSAI");
  change("Prénom", "Camille");
  change("Adresse e-mail", "essai@example.com");
  change("Téléphone", "06 39 98 00 64");
  return screen.getByRole("button", { name: "Demander la location" });
}

it.each([
  ["vtc", "VTC", 189],
  ["taxi", "Taxi", 249],
  ["vmdtr", "Moto-taxi", 299],
] as const)("simule la disponibilité %s sans inscription, paiement, suivi ou écriture", (job, label, price) => {
  const button = open(job);
  const dialog = screen.getByRole("dialog");
  expect(dialog).toHaveTextContent("Demande de disponibilité");
  expect(dialog).not.toHaveTextContent("Demande d’inscription");
  expect(dialog).toHaveTextContent("Sans paiement ni réservation immédiate");
  expect(dialog.querySelectorAll("input[required]")).toHaveLength(7);
  fireEvent.click(button);
  expect(screen.getByRole("status")).toHaveTextContent("Demande simulée");
  expect(dialog).toHaveTextContent("Location candidat libre " + label + " · " + price + " €");
  expect(dialog).toHaveTextContent("29 décembre 2026 à 11:01 · Centre fictif");
  expect(insert).not.toHaveBeenCalled();
  expect(window.dataLayer).toEqual([]);
  expect(gtag).not.toHaveBeenCalled();
});

it.each([
  ["2026-12-29", "11:01", "2026-12-29T10:01:00Z", "Heure de convocation"],
  ["2027-07-14", "12:01", "2027-07-14T10:01:00Z", "Heure de convocation"],
  ["2026-12-29", "23:59", "2026-12-29T23:00:00Z", "Date de l’examen"],
])("revérifie la convocation %s à %s en heure de Paris lors de l’envoi", (date, time, stamp, label) => {
  vi.stubEnv("VITE_CRM_LEADS_MODE", "test");
  const button = open("taxi", date, time);
  vi.setSystemTime(new Date(stamp));
  fireEvent.click(button);
  expect(screen.getByLabelText(label)).toHaveFocus();
  expect(screen.getByLabelText(label)).toHaveAccessibleDescription(/à venir/);
  expect(screen.getByLabelText("Téléphone")).toHaveValue("06 39 98 00 64");
  expect(insert).not.toHaveBeenCalled();
});

it("guide vers le centre manquant et conserve les autres champs après correction", () => {
  const button = open("vtc");
  change("Centre d’examen", "   ");
  fireEvent.click(button);
  expect(screen.getByLabelText("Centre d’examen")).toHaveFocus();
  expect(screen.getByLabelText("Centre d’examen")).toHaveAccessibleDescription(/centre d’examen/);
  change("Centre d’examen", "Autre centre fictif");
  expect(screen.queryByRole("alert")).toBeNull();
  fireEvent.click(button);
  expect(screen.getByRole("status")).toHaveTextContent("Demande simulée");
  expect(screen.getByRole("dialog")).toHaveTextContent("11:01 · Autre centre fictif");
});

it("conserve l’identifiant après perte de réponse et écarte le double envoi sans conversion d’essai", async () => {
  // Exécuter le parcours public avec base et balises strictement locales.
  vi.stubEnv("MODE", "production");
  vi.stubEnv("PROD", true);
  vi.stubEnv("VITE_SUPABASE_URL", undefined);
  vi.stubEnv("VITE_CRM_LEADS_MODE", "live");
  vi.stubGlobal("location", new URL("https://ecolet3p.fr/services/location-vehicule-examen/vmdtr?metier=taxi"));
  insert.mockRejectedValueOnce(new Error("Réponse perdue"));
  const button = open("vmdtr");
  fireEvent.click(button);
  expect(await screen.findByRole("alert")).toHaveTextContent("Enregistrement non confirmé");
  expect(window.dataLayer.filter(event => event.event === "form_submit")).toHaveLength(0);
  fireEvent.click(button);
  fireEvent.submit(button.closest("form")!);
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(insert).toHaveBeenCalledTimes(2);
  const [first, retry] = insert.mock.calls;
  expect(first[0].id).toBeTruthy();
  expect(retry[0]).toEqual(first[0]);
  expect(retry[0].formation_title).toBe("Location candidat libre Moto-taxi");
  expect(retry[0].message).toContain("Convocation le 29 décembre 2026 à 11:01 · Centre fictif");
  expect(retry[0].message).toContain("Prix affiché 299 €");
  expect(window.dataLayer.filter(event => event.event === "form_submit")).toHaveLength(1);
  expect(gtag).not.toHaveBeenCalled();
});
