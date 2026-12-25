import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { Car } from "lucide-react";
import FormationPageTemplate from "@/components/formations/FormationPageTemplate";
import CatalogueCard from "@/components/formations/CatalogueCard";
import { formationsInitiales } from "@/data/offreCatalogueData";
import type { ReactNode } from "react";
import Paiement from "@/pages/Paiement";
import FormuleSoiree from "@/pages/FormuleSoiree";
import { planningProject } from "@/components/preview52/entry";

vi.mock("@/components/layout/Layout", () => ({ default: ({ children }: { children: ReactNode }) => <>{children}</> }));
const mocks = vi.hoisted(() => ({ toast: vi.fn(), invoke: vi.fn() }));
vi.mock("@/components/seo/DynamicSEOHead", () => ({
  default: () => null, useDynamicH1: (_path: string, heading: string) => heading,
}));
vi.mock("@/components/formations/FormationsSessionsSection", () => ({ default: () => null }));
vi.mock("@/components/formations/NextCMASessionBanner", () => ({ default: () => null }));
vi.mock("@/components/formations/DepartementLinksBlock", () => ({ default: () => null }));
vi.mock("@/components/formations/ExamProgramSection", () => ({ default: () => null }));
vi.mock("@/components/formations/BlocT3PCampus", () => ({ default: () => null }));
vi.mock("@/components/formations/StepPreRegistrationForm", () => ({ default: () => null }));
vi.mock("@/hooks/use-toast", () => ({ useToast: () => ({ toast: mocks.toast }) }));
vi.mock("@/integrations/supabase/client", () => ({ supabase: { functions: { invoke: mocks.invoke } } }));
vi.mock("@/components/seo/SeoH1Text", () => ({ default: () => "Formation" }));
vi.mock("@/components/quote/QuoteModalContext", () => ({ useQuoteModal: () => ({ openQuoteModal: vi.fn() }) }));
vi.mock("@/components/ui/accordion", () => {
  const Container = ({ children }: { children: ReactNode }) => <div>{children}</div>;
  return { Accordion: Container, AccordionContent: Container, AccordionItem: Container, AccordionTrigger: Container };
});

beforeEach(() => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Réseau bloqué")));
  vi.stubGlobal("IntersectionObserver", class {
    observe() {}
    unobserve() {}
    disconnect() {}
  });
});
afterEach(() => {
  cleanup();
  expect(fetch).not.toHaveBeenCalled();
  expect(mocks.invoke).not.toHaveBeenCalled();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it("annonce les dix soirées et garde le métier dans chaque lien du soir", () => {
  render(<MemoryRouter><FormuleSoiree /></MemoryRouter>);
  expect(screen.getByText("Formation théorique incluse")).toBeVisible();
  expect(screen.getByText(/10 soirées sur 2 semaines/)).toBeInTheDocument();
  expect(screen.getByText(/Après les cours, les épreuves sur convocation/)).toBeVisible();
  expect(screen.queryByText(/Semaine 2 — Préparation & Examen/)).toBeNull();
  for (const [label, job] of [["VTC", "vtc"], ["Taxi", "taxi"], ["Moto-taxi", "vmdtr"]]) {
    const link = screen.getByRole("link", { name: `${label} 990 €` }) as HTMLAnchorElement;
    expect(planningProject(new URL(link.href))).toEqual({ job, format: "night", kind: "initial" });
  }
});

it("le bouton du soir ouvre une simulation accessible avec les 4 montants lisibles", () => {
  render(<MemoryRouter><FormuleSoiree /></MemoryRouter>);
  expect(screen.queryByRole("button", { name: /Payer avec Alma/ })).toBeNull();
  fireEvent.click(screen.getByRole("button", { name: /Voir la simulation/ }));
  const dialog = screen.getByRole("dialog", { name: /Simulation en 4 fois/ });
  expect(dialog).toHaveTextContent("ne déclenche aucun paiement");
  const amounts = within(dialog).getAllByText("247,50 €");
  expect(amounts).toHaveLength(4);
  for (const amount of amounts) expect(amount).toHaveClass("whitespace-nowrap");
  expect(within(dialog).getByRole("list")).toHaveClass("grid-cols-2");
  fireEvent.keyDown(dialog, { key: "Escape" });
  expect(screen.queryByRole("dialog")).toBeNull();
});

it.each([
  ["return", "Retour depuis Alma"],
  ["cancelled", "Paiement interrompu"],
  ["refused", "Demande non acceptée"],
])("un retour %s reste informatif", (status, title) => {
  render(<MemoryRouter initialEntries={["/paiement?payment=" + status]}><Paiement /></MemoryRouter>);
  const message = screen.getByRole("status");
  expect(message).toHaveTextContent(title);
  expect(message).toHaveTextContent("ne confirme ni votre règlement ni votre inscription");
  expect(within(message).getByRole("link")).toHaveAttribute("href", "tel:+33188750555");
});

it("un paramètre success ne permet aucune confirmation et les tarifs mobiles restent disponibles", () => {
  render(<MemoryRouter initialEntries={["/paiement?payment=success"]}><Paiement /></MemoryRouter>);
  expect(screen.queryByRole("status")).toBeNull();
  const mobile = screen.getAllByRole("list").find(list => list.classList.contains("md:hidden"))!;
  expect(mobile).toHaveTextContent("247,50 €");
  expect(mobile).toHaveTextContent("297,50 €");
});

function simulate(button: HTMLElement, title: string, price: number) {
  fireEvent.click(button);
  const dialog = within(screen.getByRole("dialog"));
  for (const [label, value] of Object.entries({ Nom: "Essai", Prénom: "Camille", Email: "test@example.com", Téléphone: "0639980012" })) {
    fireEvent.change(dialog.getByLabelText(new RegExp("^" + label)), { target: { value } });
  }
  fireEvent.click(dialog.getByRole("button", { name: /Simuler en 4/ }));
  expect(mocks.toast).toHaveBeenLastCalledWith({
    title: "Paiement simulé",
    description: title + " · " + price + " € en 4 fois. Aucun envoi à Alma.",
  });
  expect(screen.queryByRole("dialog")).toBeNull();
}

it.each(formationsInitiales)("vérifie les quatre accès de $id, formule et libellé exacts", card => {
  const job = card.id.split("-")[1] as "vtc" | "taxi" | "vmdtr";
  const label = card.title;
  const suffix = card.format === "journee" ? " (Journée)" : " (Soirée)";
  const { unmount } = render(<MemoryRouter initialEntries={[card.link]}>
    <FormationPageTemplate
      title={label} description="" canonical={"https://ecolet3p.fr/formations/" + job}
      heroImage="image.jpg" badge={label} badgeIcon={Car} heading={label} subheading="" duration="Journée ou soir"
      price={990} thirdTag={{ icon: Car, label }} category={job} profession={job} programModules={[]}
      prerequisites={[]} faqs={[]} relatedLinks={[]} seoContent={[]}
      premiumFeatures={["Coaching"]} essentielFeatures={["Révisions"]} premiumPrice={1190}
    />
  </MemoryRouter>);
  const buttons = screen.getAllByRole("button", { name: /Simuler un paiement/ });
  expect(buttons).toHaveLength(2);
  simulate(buttons.find(button => button.textContent?.includes("297,50"))!, label + " Premium" + suffix, 1190);
  simulate(buttons.find(button => button.textContent?.includes("247,50"))!, label + suffix, 990);
  simulate(screen.getByRole("button", { name: /Payer en plusieurs fois/ }), label + suffix, 990);
  unmount();
  render(<MemoryRouter><CatalogueCard formation={card} /></MemoryRouter>);
  simulate(screen.getByRole("button", { name: /Payer en plusieurs fois/ }), label + suffix, 990);
}, 15000);
