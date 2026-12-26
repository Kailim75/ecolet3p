import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import AlmaPaymentButton from "@/components/formations/AlmaPaymentButton";
import PricingPaymentBlock from "@/components/formations/PricingPaymentBlock";
import PricingCard from "@/components/formations/PricingCard";
import StepPreRegistrationForm from "@/components/formations/StepPreRegistrationForm";
import { formationsInitiales, formationsPasserelles } from "@/data/offreCatalogueData";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";

const mocks = vi.hoisted(() => ({
  preview: vi.fn(() => true), invoke: vi.fn(), toast: vi.fn(), insert: vi.fn(),
}));
vi.mock("@/lib/sitePreview", async original => ({
  ...(await original<typeof import("@/lib/sitePreview")>()), isSitePreview: mocks.preview,
}));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: mocks.invoke }, from: () => ({ insert: mocks.insert }) },
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock("@/lib/publicSessions", async original => ({
  ...(await original<typeof import("@/lib/publicSessions")>()), fetchPublicSessions: vi.fn(),
}));

beforeEach(() => {
  mocks.preview.mockReturnValue(true);
  mocks.invoke.mockResolvedValue({ error: new Error("Fournisseur simulé") });
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Aucun réseau autorisé")));
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});
afterEach(() => {
  cleanup();
  expect(fetch).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.clearAllMocks();
});

function checkSimulation(total: number, title: string) {
  fireEvent.click(screen.getByRole("button", { name: /Simuler les échéances Alma/ }));
  const dialog = screen.getByRole("dialog");
  expect(dialog).toHaveTextContent(title);
  expect(dialog).toHaveTextContent("Total de " + total + " € TTC");
  expect(dialog.querySelector("form,input")).toBeNull();
  for (const n of [2,3,4]) {
    const button = screen.getByRole("button", { name: new RegExp(n + " fois") });
    fireEvent.click(button);
    expect(button).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("status")).toHaveTextContent((total/n).toFixed(2).replace(".", ",") + " €");
  }
  expect(mocks.invoke).not.toHaveBeenCalled();
  expect(mocks.insert).not.toHaveBeenCalled();
}

it.each(formationsInitiales.flatMap(card => (["essentiel", "premium"] as const).map(tier => ({ card, tier }))))(
  "simule sans coordonnées ni commande en production pour $card.id en $tier",
  ({ card, tier }) => {
    mocks.preview.mockReturnValue(false);
    const job = card.id.split("-")[1] as "vtc" | "taxi" | "vmdtr";
    const price = tier === "premium" ? 1190 : 990;
    render(<PricingPaymentBlock formationTitle={card.title} initial={{ job, tier, rhythm: card.format }}
      tier={tier} price={price} onRegister={vi.fn()} />);
    checkSimulation(price, card.title + (tier === "premium" ? " Premium" : "") + (card.format === "journee" ? " (Journée)" : " (Soirée)"));
  },
);

it.each(formationsPasserelles)("conserve le métier choisi sur la fiche $id", card => {
  mocks.preview.mockReturnValue(false);
  render(<PricingCard {...card} offerId={card.id} onRegister={vi.fn()} />);
  checkSimulation(665, card.title);
});

it.each([
  { formationTitle: "Formation VTC (Soirée)", price: 665, offerId: "initiale-vtc-soiree" },
  { formationTitle: "Formation VTC (Journée)", price: 990, offerId: "initiale-vtc-soiree" },
  { formationTitle: "Passerelle Taxi", price: 665, offerId: "passerelle-vtc" },
  { formationTitle: "Passerelle VTC ↔ TAXI ↔ VMDTR", price: 665 },
  { formationTitle: "Formation Formation Taxi Journée", price: 1190 },
  { formationTitle: "Formation Taxi Premium (Journée)", price: 1190, offerId: "pack-entrepreneur-journee" },
])("bloque aussi la simulation de $formationTitle avec une désignation ou un montant incohérent", props => {
  render(<AlmaPaymentButton {...props} />);
  fireEvent.click(screen.getByRole("button", { name: /Simuler les échéances Alma/ }));
  expect(screen.getByRole("alert")).toHaveTextContent(/tarif ou la formule/);
  expect(screen.queryByRole("status")).toBeNull();
  expect(mocks.invoke).not.toHaveBeenCalled();
});

it("oublie l’échéance choisie à la fermeture", () => {
  render(<AlmaPaymentButton initial={{ job: "vtc", tier: "premium", rhythm: "soiree" }}
    formationTitle="Formation VTC" price={1190} />);
  const open = screen.getByRole("button", { name: /Simuler les échéances Alma/ });
  fireEvent.click(open);
  fireEvent.click(screen.getByRole("button", { name: /2 fois/ }));
  fireEvent.click(screen.getByRole("button", { name: "Fermer la simulation" }));
  fireEvent.click(open);
  expect(screen.getByRole("button", { name: /4 fois/ })).toHaveAttribute("aria-pressed", "true");
  expect(mocks.invoke).not.toHaveBeenCalled();
});

it("conserve Premium après changement de créneau et transmet le prix dans les notes CRM simulées", async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-21T08:30:00Z"));
  vi.stubEnv("VITE_CRM_LEADS_MODE", "test");
  const night: PublicSession = {
    id: crypto.randomUUID(), start_date: "2027-02-08", end_date: "2027-02-19",
    start_time: "18:00", end_time: "21:30", web_mode: null, web_schedule: null,
    web_title: null, location: "Montrouge", max_participants: 12, current_participants: 0,
    price_override: null, formations: { title: "Formation VTC", category: "vtc", price: 990 },
  };
  const day = { ...night, id: crypto.randomUUID(), start_date: "2027-02-15", start_time: "09:30", end_time: "16:30" };
  mocks.insert.mockResolvedValue({ error: null });
  vi.mocked(fetchPublicSessions).mockImplementation(async args => args?.id ? [day] : [night, day]);
  render(<StepPreRegistrationForm isOpen onClose={vi.fn()} offerId="initiale-vtc" defaultFormation="Formation VTC" premium />);
  fireEvent.click(await screen.findByRole("button", { name: /18:00/ }));
  fireEvent.change(screen.getByRole("textbox", { name: "Prénom" }), { target: { value: "Camille" } });
  fireEvent.click(screen.getByRole("button", { name: "Modifier" }));
  fireEvent.click(await screen.findByRole("button", { name: /09:30/ }));
  expect(screen.getByRole("textbox", { name: "Prénom" })).toHaveValue("Camille");
  expect(screen.getByRole("dialog")).toHaveTextContent(/Premium.*1190 €/);
  for (const [name, value] of Object.entries({
    Nom: "Essai", "Adresse e-mail": "test@example.com", "Téléphone": "0639980012",
    "Adresse postale": "3 rue Test", "Code postal": "01234", "Ville": "Ville fictive",
  })) fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "Demander une place" }));
  await screen.findByText("Demande enregistrée");
  expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({
    formation_title: "VTC", session_id: day.id, message: expect.stringMatching(/Premium[\s\S]*1190 €/),
  }));
});
