import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import Contact from "@/pages/Contact";
import NosChiffres from "@/pages/NosChiffres";
import PreparationExamenEnLigne from "@/pages/PreparationExamenEnLigne";
import LocationVehiculeExamen from "@/pages/LocationVehiculeExamen";

const services = vi.hoisted(() => ({
  preview: vi.fn(() => true),
  insert: vi.fn(async (): Promise<{ error: { code: string } | null }> => ({ error: null })),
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
vi.mock("@/components/seo/DynamicSEOHead", () => ({
  default: () => null, useDynamicH1: (_path: string, title: string) => title,
}));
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

it("conserve l’objet de l’aide individuelle à 290 € même après modification du message", async () => {
  services.preview.mockReturnValue(false);
  render(<MemoryRouter initialEntries={["/contact?projet=accompagnement-individuel&prix=1&message=ignore#formulaire"]}><Contact /></MemoryRouter>);
  const choice = screen.getByRole("button", { name: /Accompagnement administratif individuel/ });
  const message = screen.getByLabelText(/^Votre message/);
  expect(choice).toHaveAttribute("aria-pressed", "true");
  expect(message).toHaveValue("Je souhaite bénéficier de l’accompagnement administratif individuel à 290 €.");
  fireEvent.click(choice);
  expect(message).toHaveValue("");
  fireEvent.click(choice);
  for (const [label, value] of [
    [/^Nom/, "ESSAI"], [/^Prénom/, "Camille"], [/^Téléphone/, "0639980001"],
    [/^Adresse e-mail/, "camille@example.com"], [/^Votre message/, "Le mardi si possible."],
  ] as const) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Envoyer ma demande" }));
  await screen.findByText("Demande envoyée avec succès");
  const record = expect.objectContaining({
    formation: "Accompagnement administratif individuel · 290 €",
    message: "Le mardi si possible.",
  });
  expect(services.insert).toHaveBeenCalledWith(record);
  expect(services.invoke).toHaveBeenCalledWith("notify-contact-request", { body: { record } });
});

it("valide les coordonnées et le consentement avant tout envoi", async () => {
  services.preview.mockReturnValue(false);
  render(<MemoryRouter initialEntries={["/contact"]}><Contact /></MemoryRouter>);
  expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Contacter l’École T3P");
  const button = screen.getByRole("button", { name: "Envoyer ma demande" });
  fireEvent.click(button);
  expect(screen.getByLabelText(/^Nom/)).toHaveFocus();
  expect(screen.getAllByRole("alert")).toHaveLength(5);
  for (const [label, value] of [
    [/^Nom/, "ESSAI"], [/^Prénom/, "Jean Pierre"], [/^Téléphone/, "012"], [/^Adresse e-mail/, "sans-arobase"],
  ] as const) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(button);
  expect(screen.getByLabelText(/^Téléphone/)).toHaveFocus();
  expect(screen.getAllByRole("alert")).toHaveLength(3);
  fireEvent.change(screen.getByLabelText(/^Téléphone/), { target: { value: "0639980001" } });
  fireEvent.change(screen.getByLabelText(/^Adresse e-mail/), { target: { value: "test@example.com" } });
  fireEvent.click(button);
  expect(screen.getByRole("checkbox")).toHaveFocus();
  expect(services.insert).not.toHaveBeenCalled();
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(button);
  expect(await screen.findByText("Demande envoyée avec succès")).toBeVisible();
  expect(services.insert).toHaveBeenCalledWith(expect.objectContaining({ full_name: "Jean Pierre · ESSAI" }));
  expect(services.tracking).toHaveBeenCalledOnce();
});

it("conserve le texte modifié et le même identifiant lors d’une reprise, sans convertir un doublon", async () => {
  services.preview.mockReturnValue(false);
  services.insert.mockRejectedValueOnce(new Error("Hors ligne")).mockResolvedValueOnce({ error: { code: "23505" } });
  render(<MemoryRouter initialEntries={["/contact?projet=pratique-en-ligne&metier=vtc"]}><Contact /></MemoryRouter>);
  for (const [label, value] of [
    [/^Nom/, "ESSAI"], [/^Prénom/, "Camille"], [/^Téléphone/, "0639980001"],
    [/^Adresse e-mail/, "camille@example.com"], [/^Votre message/, "Ma question"],
  ] as const) fireEvent.change(screen.getByLabelText(label), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "Changer de demande" }));
  fireEvent.click(screen.getByRole("checkbox"));
  const button = screen.getByRole("button", { name: "Envoyer ma demande" });
  fireEvent.click(button);
  expect(await screen.findByText(/Envoi impossible/)).toHaveFocus();
  expect(screen.getByLabelText(/^Votre message/)).toHaveValue("Ma question");
  expect(screen.getByLabelText(/^Téléphone/)).toHaveValue("0639980001");
  fireEvent.click(button);
  expect(await screen.findByText(/semble déjà enregistrée/)).toHaveFocus();
  expect(services.insert).toHaveBeenCalledTimes(2);
  expect(services.insert.mock.calls[0]).toEqual(services.insert.mock.calls[1]);
  expect(services.invoke).not.toHaveBeenCalled();
  expect(services.tracking).not.toHaveBeenCalled();
});

it("sépare les chiffres de l’école de l’espace examen individuel", () => {
  render(<MemoryRouter><NosChiffres /></MemoryRouter>);
  expect(screen.queryByText(/94\s*%/)).toBeNull();
  expect(screen.getByText("Réussite à l’écrit")).toBeInTheDocument();
  expect(screen.getByText("Réussite à la conduite")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /Accéder à mon espace examen/ })).toHaveAttribute("href", "/resultats");
});
