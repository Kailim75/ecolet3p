import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import AlmaPaymentButton from "@/components/formations/AlmaPaymentButton";
import PricingPaymentBlock from "@/components/formations/PricingPaymentBlock";
import PricingCard from "@/components/formations/PricingCard";
import StepPreRegistrationForm from "@/components/formations/StepPreRegistrationForm";
import { formationsInitiales, formationsPasserelles } from "@/data/offreCatalogueData";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";
import { validateAlmaRequest } from "@/lib/almaValidation";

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

function fillCheckout() {
  const values = { Prénom: "Camille", Nom: "Essai", Email: "test@example.com", Téléphone: "0639980012" };
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(new RegExp("^" + label)), { target: { value } });
  }
  return screen.getByLabelText(/^Nom/).closest("form")!;
}

async function expectRequest(form: HTMLFormElement, id: string, price: number) {
  fireEvent.submit(form);
  fireEvent.submit(form);
  await waitFor(() => expect(mocks.invoke).toHaveBeenCalledOnce());
  const [handler, { body }] = mocks.invoke.mock.calls[0];
  expect(handler).toBe("create-alma-payment");
  expect(body).toMatchObject({ offer_id: id, installments_count: 4 });
  expect(body).not.toHaveProperty("amount");
  expect(body).not.toHaveProperty("formation_title");
  const checked = validateAlmaRequest(body);
  expect(checked.ok && checked.value.offer.amountCents).toBe(price * 100);
  await screen.findByRole("alert"); // Le prestataire simulé refuse la transaction.
  expect(mocks.toast).not.toHaveBeenCalledWith(expect.objectContaining({ title: "Paiement simulé" }));
}

it.each(formationsInitiales.flatMap(card => (["essentiel", "premium"] as const).map(tier => ({ card, tier }))))(
  "transmet la référence exacte de $card.id en $tier sans doubler la demande",
  async ({ card, tier }) => {
    mocks.preview.mockReturnValue(false);
    const job = card.id.split("-")[1] as "vtc" | "taxi" | "vmdtr";
    const price = tier === "premium" ? 1190 : 990;
    render(<PricingPaymentBlock formationTitle={card.title} initial={{ job, tier }}
      tier={tier} price={price} onRegister={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Payer avec Alma/ }));
    const form = fillCheckout();
    fireEvent.submit(form);
    expect(mocks.invoke).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText(card.format === "journee" ? "5 journées" : "10 soirées"));
    await expectRequest(form, tier === "premium" ? card.id.replace("initiale-", "premium-") : card.id, price);
  },
);

it.each(formationsPasserelles)("transmet le métier choisi sur la fiche $id", async card => {
  mocks.preview.mockReturnValue(false);
  render(<PricingCard {...card} offerId={card.id} onRegister={vi.fn()} />);
  fireEvent.click(screen.getByRole("button", { name: /Payer en plusieurs fois/ }));
  await expectRequest(fillCheckout(), card.id, 665);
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
  fireEvent.click(screen.getByRole("button", { name: /Payer en plusieurs fois/ }));
  fireEvent.submit(fillCheckout());
  expect(screen.getByRole("alert")).toHaveTextContent(/tarif ou la formule/);
  expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({ variant: "destructive" }));
  expect(mocks.invoke).not.toHaveBeenCalled();
});

it("ne simule Premium qu’après validation de la référence et vide les données après fermeture", () => {
  render(<AlmaPaymentButton initial={{ job: "vtc", tier: "premium", rhythm: "soiree" }}
    formationTitle="Formation VTC" price={1190} />);
  const open = screen.getByRole("button", { name: /Payer en plusieurs fois/ });
  fireEvent.click(open);
  expect(screen.getByLabelText("10 soirées")).toBeChecked();
  const form = fillCheckout();
  fireEvent.click(screen.getByLabelText("5 journées"));
  fireEvent.submit(form);
  expect(mocks.toast).toHaveBeenCalledWith(expect.objectContaining({
    title: "Paiement simulé", description: expect.stringContaining("Formation VTC Premium (Journée)"),
  }));
  expect(mocks.invoke).not.toHaveBeenCalled();
  fireEvent.click(open);
  expect(screen.getByLabelText(/^Nom/)).toHaveValue("");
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
