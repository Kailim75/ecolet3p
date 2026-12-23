import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import LeadCaptureForm from "@/components/simulator/LeadCaptureForm";
import AlmaPaymentButton from "@/components/formations/AlmaPaymentButton";
import PricingPaymentBlock from "@/components/formations/PricingPaymentBlock";

const mocks = vi.hoisted(() => ({
  preview: vi.fn(() => true),
  insert: vi.fn(),
  invoke: vi.fn(),
  track: vi.fn(),
  analytics: vi.fn(),
  toast: vi.fn(),
}));
vi.mock("@/lib/sitePreview", () => ({ isSitePreview: mocks.preview }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ insert: mocks.insert }), functions: { invoke: mocks.invoke } },
}));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }), toast: mocks.toast }));
vi.mock("@/lib/trackConversion", () => ({ trackLeadConversion: mocks.track }));
vi.mock("@/lib/analytics", () => ({ analytics: { trackFormSubmission: mocks.analytics } }));

beforeEach(() => {
  mocks.preview.mockReturnValue(true);
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

function noSubmission() {
  expect(mocks.insert).not.toHaveBeenCalled();
  expect(mocks.invoke).not.toHaveBeenCalled();
  expect(mocks.track).not.toHaveBeenCalled();
  expect(mocks.analytics).not.toHaveBeenCalled();
}

function enter(element: HTMLElement, value: string) {
  fireEvent.change(element, { target: { value } });
}

it.each(["catalogue", "fiche"])("Alma %s valide les champs et simule sans paiement", (source) => {
  const product = { formationTitle: "Formation VTC", price: 990 };
  if (source === "catalogue") {
    render(<AlmaPaymentButton {...product} />);
    fireEvent.click(screen.getByRole("button", { name: /Payer en plusieurs fois/ }));
  } else {
    render(<PricingPaymentBlock {...product} onRegister={vi.fn()} />);
    fireEvent.click(screen.getByRole("button", { name: /Simuler un paiement/ }));
  }
  enter(screen.getByLabelText(/^Nom/), "ESSAI");
  enter(screen.getByLabelText(/^Prénom/), "Camille");
  enter(screen.getByLabelText(/^Email/), "camille@example.com");
  const tel = screen.getByLabelText(/^Téléphone/);
  const form = tel.closest("form")!;
  enter(tel, "01");
  fireEvent.submit(form);
  expect(mocks.toast).toHaveBeenLastCalledWith(expect.objectContaining({ variant: "destructive" }));
  enter(tel, "0639980001");
  fireEvent.submit(form);
  expect(mocks.toast).toHaveBeenLastCalledWith(expect.objectContaining({ title: "Paiement simulé" }));
  noSubmission();
});

function startSimulation(onSuccess: () => void) {
  render(<LeadCaptureForm
    inputs={{ profession: "vtc", hoursPerDay: 8, daysPerWeek: 5, avgFare: 20, ridesPerHour: 2 }}
    results={{ monthlyRevenue: 5000, monthlyCharges: 3000, monthlyNet: 2000, dailyNet: 100 }}
    onSuccess={onSuccess}
  />);
  enter(screen.getByPlaceholderText(/^Prénom/), "Camille");
  enter(screen.getByPlaceholderText(/^Email/), "camille@example.com");
  enter(screen.getByPlaceholderText(/^Téléphone/), "0639980001");
  return screen.getByPlaceholderText(/^Nom/).closest("form")!;
}

it("simulateur en aperçu exige le nom sans transmettre les coordonnées", () => {
  const done = vi.fn();
  const form = startSimulation(done);
  fireEvent.submit(form);
  expect(done).not.toHaveBeenCalled();
  enter(screen.getByPlaceholderText(/^Nom/), "ESSAI");
  fireEvent.submit(form);
  expect(done).toHaveBeenCalledOnce();
  noSubmission();
});

it("simulateur hors aperçu ne double pas la demande et supporte un suivi défaillant", async () => {
  mocks.preview.mockReturnValue(false);
  mocks.insert.mockResolvedValue({ error: null });
  mocks.invoke.mockResolvedValue({ error: null });
  mocks.track.mockImplementationOnce(() => { throw new Error("Mesure bloquée"); });
  mocks.analytics.mockImplementationOnce(() => { throw new Error("Analytics indisponible"); });
  const done = vi.fn();
  const form = startSimulation(done);
  enter(screen.getByPlaceholderText(/^Nom/), "ESSAI");
  fireEvent.submit(form);
  fireEvent.submit(form);
  await waitFor(() => expect(done).toHaveBeenCalledOnce());
  expect(mocks.insert).toHaveBeenCalledOnce();
  expect(mocks.invoke).toHaveBeenCalledOnce();
  expect(mocks.track).toHaveBeenCalledOnce();
});
