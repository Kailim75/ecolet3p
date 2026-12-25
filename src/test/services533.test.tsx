import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { Car } from "lucide-react";
import FormationPageTemplate from "@/components/formations/FormationPageTemplate";
import LocationVehiculeExamen from "@/pages/LocationVehiculeExamen";
import Contact from "@/pages/Contact";
import { buildPayload } from "../../supabase/functions/_shared/crmLeads";

const mocks = vi.hoisted(() => ({ insert: vi.fn(), notify: vi.fn(), conversion: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ insert: mocks.insert }), functions: { invoke: mocks.notify } },
}));
vi.mock("@/lib/trackConversion", () => ({ trackLeadConversion: mocks.conversion }));
vi.mock("@/lib/analytics", () => ({ analytics: { trackFormSubmission: vi.fn(), trackCTAClick: vi.fn() } }));
vi.mock("@/components/home/TrustBar", () => ({ default: () => null }));
vi.mock("@/components/layout/Layout", () => ({ default: ({ children }: { children: React.ReactNode }) => children }));
vi.mock("@/components/seo/DynamicSEOHead", () => ({
  default: () => null, useDynamicH1: (_path: string, heading: string) => heading,
}));
vi.mock("@/components/formations/FormationsSessionsSection", () => ({ default: () => null }));
vi.mock("@/components/formations/NextCMASessionBanner", () => ({ default: () => null }));
vi.mock("@/components/formations/DepartementLinksBlock", () => ({ default: () => null }));
vi.mock("@/components/formations/ExamProgramSection", () => ({ default: () => null }));
vi.mock("@/components/formations/BlocT3PCampus", () => ({ default: () => null }));
vi.mock("@/components/formations/AlmaPaymentButton", () => ({ default: () => null }));
vi.mock("@/components/formations/PricingPaymentBlock", () => ({ default: () => null }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: vi.fn() }) }));
vi.mock("@/components/ui/accordion", () => ({
  Accordion: () => null, AccordionItem: () => null, AccordionTrigger: () => null, AccordionContent: () => null,
}));
vi.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ id, checked, onCheckedChange }: { id: string; checked: boolean; onCheckedChange: (value: boolean) => void }) =>
    <input id={id} type="checkbox" checked={checked} onChange={(e) => onCheckedChange(e.target.checked)} />,
}));

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-22T13:00:00Z"));
  vi.stubGlobal("IntersectionObserver", class { observe() {} unobserve() {} disconnect() {} });
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Aucun réseau autorisé")));
  vi.stubEnv("VITE_CRM_LEADS_MODE", "simulate");
  mocks.insert.mockResolvedValue({ error: null });
});

afterEach(() => {
  cleanup();
  expect(fetch).not.toHaveBeenCalled();
  vi.useRealTimers();
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const professions = [
  ["vtc", "VTC", 189],
  ["taxi", "Taxi", 249],
  ["vmdtr", "Moto-taxi", 299],
] as const;

const entered = {
  first_name: "Jean Pierre", last_name: "de La Tour", email: "jp@example.com", phone: "0639980014",
};
const change = (name: RegExp, value: string) => fireEvent.change(screen.getByLabelText(name), { target: { value } });
function fill() {
  change(/^Nom/, entered.last_name);
  change(/^Prénom/, entered.first_name);
  change(/^Téléphone/, entered.phone);
  change(/^Adresse e-mail/, entered.email);
}

function checkSaved(test: boolean, formation: string, details: string[]) {
  expect(mocks.notify).not.toHaveBeenCalled();
  expect(mocks.conversion).not.toHaveBeenCalled();
  if (!test) return expect(mocks.insert).not.toHaveBeenCalled();
  expect(mocks.insert).toHaveBeenCalledOnce();
  const record = mocks.insert.mock.calls[0][0];
  const result = buildPayload("pre_registrations", { ...record, created_at: new Date().toISOString() });
  expect(result).toMatchObject({ payload: { ...entered, formation_title: formation } });
  if ("payload" in result) for (const detail of details) expect(result.payload.message).toContain(detail);
}

for (const test of [false, true]) {
  const mode = test ? "test CRM simulé" : "aperçu";
  it.each(professions)("ouvre le devis %s sans nouvelle sélection en " + mode, async (job, label) => {
    if (test) vi.stubEnv("VITE_CRM_LEADS_MODE", "test");
    render(<MemoryRouter><FormationPageTemplate
      title={label} description="" canonical={"https://ecolet3p.fr/formations/" + job}
      heroImage="image.jpg" badge={label} badgeIcon={Car} heading={label} subheading="" duration="Journée ou soir"
      price={990} thirdTag={{ icon: Car, label }} category={job} profession={job} programModules={[]}
      prerequisites={[]} faqs={[]} relatedLinks={[]} seoContent={[]}
    /></MemoryRouter>);
    const mobile = screen.getByRole("list", { name: /Comparatif/ });
    expect(mobile).toHaveClass("md:hidden");
    const rows = within(mobile).getAllByRole("listitem");
    expect(rows).toHaveLength(3);
    for (const row of rows.slice(0, 2)) {
      expect(row).toHaveTextContent(/990 €.*2 h de conduite et véhicule inclus.*4 × 247,50 €/);
    }
    expect(rows[2]).toHaveTextContent(/En ligne.*596 €.*en supplément, sur devis/);
    expect(screen.getByRole("table", { name: /Comparatif/ }).parentElement).toHaveClass("hidden", "md:block");
    expect(screen.getByText(/trois formules incluent la formation théorique/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Demander un devis pour la pratique" }));
    const dialog = within(screen.getByRole("dialog"));
    expect(screen.getByRole("dialog")).toHaveTextContent(label + " · En ligne");
    expect(dialog.getAllByRole("textbox")).toHaveLength(4);
    fill();
    fireEvent.click(dialog.getByRole("button", { name: "Demander un devis" }));
    expect(await dialog.findByRole("status")).toHaveTextContent(test ? "Demande enregistrée" : "Demande simulée");
    checkSaved(test, job.toUpperCase(), [label, "En ligne", "premier passage pratique"]);
  });

  it.each(professions)("conserve le bon véhicule %s, le coût et la convocation en " + mode, async (job, label, price) => {
    if (test) vi.stubEnv("VITE_CRM_LEADS_MODE", "test");
    render(<MemoryRouter><LocationVehiculeExamen /></MemoryRouter>);
    fireEvent.click(screen.getByRole("button", { name: new RegExp("réservation.*" + job + ".*" + price + " €", "i") }));
    const dialog = within(screen.getByRole("dialog"));
    expect(screen.getByRole("dialog")).toHaveTextContent("Location candidat libre " + label + " · " + price + " €");
    change(/Date de l.examen/, "2026-12-21");
    change(/Heure de convocation/, "11:00");
    change(/Centre d.examen/, "Centre fictif");
    fill();
    const send = dialog.getByRole("button", { name: "Demander la location" });
    fireEvent.click(send);
    expect(dialog.getByRole("alert")).toHaveTextContent(/à venir/);
    expect(mocks.insert).not.toHaveBeenCalled();
    change(/Date de l.examen/, "2027-02-25");
    fireEvent.click(send);
    expect(await dialog.findByRole("status")).toHaveTextContent(test ? "Demande enregistrée" : "Demande simulée");
    checkSaved(test, "Location candidat libre " + label, ["25 février 2027", "11:00", "Centre fictif", price + " €"]);
  });
}

it("conserve une séparation lisible du prénom composé et du nom à particule dans le champ historique du contact", async () => {
  vi.stubEnv("PROD", true);
  vi.stubEnv("MODE", "production");
  vi.stubEnv("VITE_SUPABASE_URL", undefined);
  vi.stubEnv("VITE_CRM_LEADS_MODE", undefined);
  vi.stubGlobal("location", new URL("https://ecolet3p.fr/contact"));
  render(<MemoryRouter initialEntries={["/contact?projet=vmdtr#formulaire"]}><Contact /></MemoryRouter>);
  expect(screen.getByRole("button", { name: /Moto-taxi/ })).toHaveAttribute("aria-pressed", "true");
  fill();
  fireEvent.click(screen.getByRole("checkbox"));
  fireEvent.click(screen.getByRole("button", { name: "Envoyer ma demande" }));
  await screen.findByText("Demande envoyée avec succès");
  expect(mocks.insert).toHaveBeenCalledOnce();
  expect(mocks.conversion).toHaveBeenCalledOnce();
  expect(mocks.insert).toHaveBeenCalledWith(expect.objectContaining({
    full_name: "Jean Pierre · de La Tour", formation: "vmdtr",
  }));
});

it("efface une réservation abandonnée avant d’ouvrir celle d’un autre véhicule", () => {
  render(<MemoryRouter><LocationVehiculeExamen /></MemoryRouter>);
  fireEvent.click(screen.getByRole("button", { name: /réservation.*VTC/ }));
  change(/Date de l.examen/, "2027-02-25");
  change(/Heure de convocation/, "11:00");
  change(/Centre d.examen/, "Centre fictif");
  fill();
  fireEvent.click(screen.getByRole("button", { name: "Fermer la fenêtre" }));
  fireEvent.click(screen.getByRole("button", { name: /réservation.*TAXI/ }));
  expect(screen.getByRole("dialog")).toHaveTextContent("Location candidat libre Taxi · 249 €");
  for (const field of [/^Prénom/, /^Nom/, /^Téléphone/, /^Adresse e-mail/, /Date de l.examen/, /Heure de convocation/, /Centre d.examen/]) {
    expect(screen.getByLabelText(field)).toHaveValue("");
  }
  expect(mocks.insert).not.toHaveBeenCalled();
});
