import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import Contact from "@/pages/Contact";
import NosChiffres from "@/pages/NosChiffres";
import PreparationExamenEnLigne from "@/pages/PreparationExamenEnLigne";
import LocationVehiculeExamen from "@/pages/LocationVehiculeExamen";

const services = vi.hoisted(() => ({
  preview: vi.fn(() => true),
  insert: vi.fn(async () => ({ error: null })),
  invoke: vi.fn(),
  tracking: vi.fn(),
}));

vi.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ id, checked, onCheckedChange }: { id: string; checked: boolean; onCheckedChange: (value: boolean) => void }) =>
    <input id={id} type="checkbox" checked={checked} onChange={(e) => onCheckedChange(e.target.checked)} />,
}));
vi.mock("@/components/ui/accordion", () => ({
  Accordion: () => null,
  AccordionItem: () => null,
  AccordionTrigger: () => null,
  AccordionContent: () => null,
}));
vi.mock("@/lib/sitePreview", () => ({ isSitePreview: services.preview, siteLeadMode: () => services.preview() ? "simulate" : "live" }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ insert: services.insert }), functions: { invoke: services.invoke } },
}));
vi.mock("@/lib/trackConversion", () => ({ trackLeadConversion: services.tracking }));
vi.mock("@/lib/analytics", () => ({ analytics: { trackFormSubmission: vi.fn() } }));
vi.mock("@/components/home/TrustBar", () => ({ default: () => null }));
vi.mock("@/components/layout/Layout", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/components/seo/DynamicSEOHead", () => ({ default: () => null }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));

beforeEach(() => {
  services.preview.mockReturnValue(true);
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

const quote = "/contact?projet=pratique-en-ligne#formulaire";

it("conserve l’objet du devis depuis les pages en ligne et location", () => {
  for (const page of [<PreparationExamenEnLigne key="en-ligne" />, <LocationVehiculeExamen key="location" />]) {
    const { unmount } = render(<MemoryRouter>{page}</MemoryRouter>);
    expect(screen.getByRole("link", { name: /Demander un devis pour la pratique/ })).toHaveAttribute("href", quote);
    unmount();
  }
});

it.each([["taxi", "Taxi"], ["vtc", "VTC"], ["vmdtr", "Moto-taxi"]])("reprend le métier %s dans le devis modifiable", (job, label) => {
  render(<MemoryRouter initialEntries={["/contact?projet=pratique-en-ligne&metier=" + job + "&message=ignore"]}><Contact /></MemoryRouter>);
  const message = screen.getByLabelText(/^Votre message/);
  expect(message).toHaveValue("Examen " + label + " · Je souhaite un devis pour la conduite et le véhicule du premier passage.");
  fireEvent.click(screen.getByRole("button", { name: "Changer de demande" }));
  expect(message).toHaveValue("");
});

it("ignore les paramètres non prévus et autorise une correction sans perdre le nom", () => {
  render(<MemoryRouter initialEntries={["/contact?projet=inconnu&lastName=ignore"]}><Contact /></MemoryRouter>);
  expect(screen.getByLabelText(/^Nom/)).toHaveValue("");
  fireEvent.change(screen.getByLabelText(/^Nom/), { target: { value: "ESSAI" } });
  fireEvent.click(screen.getByRole("button", { name: /Pratique après formation en ligne/ }));
  expect(screen.getByRole("heading", { name: "Devis pour la pratique" })).toBeVisible();
  fireEvent.click(screen.getByRole("button", { name: "Changer de demande" }));
  expect(screen.getByRole("heading", { name: "Parlez-nous de votre projet" })).toBeVisible();
  expect(screen.getByLabelText(/^Nom/)).toHaveValue("ESSAI");
});

it.each([true, false])("devis du premier passage avec services simulés, aperçu %s", async (preview) => {
  services.preview.mockReturnValue(preview);
  render(<MemoryRouter initialEntries={[quote]}><Contact /></MemoryRouter>);
  expect(screen.getByRole("heading", { name: "Devis pour la pratique" })).toBeVisible();
  for (const [label, value] of [
    [/^Nom/, "ESSAI"], [/^Prénom/, "Camille"], [/^Téléphone/, "0639980001"],
    [/^Adresse e-mail/, "camille@example.com"], [/^Votre message/, "Taxi"],
  ] as const) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } });
  }
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: /^(Envoyer|Simuler) ma demande/ }));
  if (preview) {
    expect(screen.getByText("Demande simulée")).toBeVisible();
    expect(services.insert).not.toHaveBeenCalled();
    expect(services.invoke).not.toHaveBeenCalled();
    expect(services.tracking).not.toHaveBeenCalled();
  } else {
    await waitFor(() => expect(services.insert).toHaveBeenCalledOnce());
    expect(services.insert).toHaveBeenCalledWith(expect.objectContaining({
      formation: expect.stringMatching(/Devis.*premier passage.*Formation en ligne/),
      message: "Taxi",
    }));
    expect(services.tracking).toHaveBeenCalledOnce();
  }
  fireEvent.click(screen.getByRole("button", { name: "Envoyer une autre demande" }));
  expect(screen.getByLabelText(/^Nom/)).toHaveValue("");
  expect(screen.getByRole("heading", { name: "Parlez-nous de votre projet" })).toBeVisible();
});

it("sépare les chiffres de l’école de l’espace examen individuel", () => {
  render(<MemoryRouter><NosChiffres /></MemoryRouter>);
  expect(screen.queryByText(/94\s*%/)).toBeNull();
  expect(screen.getByText("Réussite à l’écrit")).toBeInTheDocument();
  expect(screen.getByText("Réussite à la conduite")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Accéder à mon espace examen/ })).toHaveAttribute("href", "/resultats");
});
