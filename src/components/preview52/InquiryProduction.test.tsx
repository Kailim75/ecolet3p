import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { COOKIE_CONSENT_KEY } from "@/lib/cookieConsent";
import InquiryForm, { leadMode } from "./InquiryForm";

const { insert } = vi.hoisted(() => ({ insert: vi.fn() }));
vi.mock("@/integrations/supabase/client", () => ({
  supabase: { from: () => ({ insert }) },
}));

beforeEach(() => {
  vi.stubEnv("PROD", true);
  vi.stubEnv("MODE", "production");
  vi.stubEnv("VITE_CRM_LEADS_MODE", undefined);
  vi.stubEnv("VITE_SUPABASE_URL", undefined);
  vi.stubGlobal("location", new URL("https://ecolet3p.fr/"));
  vi.stubGlobal("gtag", vi.fn());
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("Réseau interdit")));
  insert.mockResolvedValue({ error: null });
});

afterEach(() => {
  cleanup();
  localStorage.removeItem(COOKIE_CONSENT_KEY);
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

it.each([
  ["https://ecolet3p.fr", "live"],
  ["https://www.ecolet3p.fr", "live"],
  ["http://www.ecolet3p.fr", "simulate"],
  ["https://ecolet3p.fr.example.org", "simulate"],
  ["https://preview--ecolet3p.lovable.app", "simulate"],
  ["https://ecolet3p.lovable.app", "simulate"],
  ["http://localhost:5173", "simulate"],
] as const)("vérifie l’origine %s avant toute écriture", (url, mode) => {
  vi.stubGlobal("location", new URL(url));
  expect(leadMode()).toBe(mode);
  vi.stubEnv("VITE_CRM_LEADS_MODE", "live");
  expect(leadMode()).toBe(mode);
  vi.stubEnv("PROD", false);
  expect(leadMode()).toBe("simulate");
});

it("respecte les réglages de simulation et isole les demandes de test", () => {
  vi.stubEnv("VITE_CRM_LEADS_MODE", "simulate");
  expect(leadMode()).toBe("simulate");
  vi.stubEnv("VITE_CRM_LEADS_MODE", "test");
  expect(leadMode()).toBe("simulate");
  vi.stubEnv("VITE_SUPABASE_URL", "https://sqnraqojjyfupblfggub.supabase.co");
  expect(leadMode()).toBe("test");
});

it.each([
  ["call", "tel:+33188750555"],
  ["whatsapp", "https://wa.me/33783787663"],
] as const)("active %s sur le site en ligne seulement", (type, href) => {
  const ui = <InquiryForm request={{ type }} onDone={vi.fn()} onChangeChoice={vi.fn()} onRefresh={vi.fn()} />;
  render(ui);
  expect(screen.getByRole("link")).toHaveAttribute("href", href);
  cleanup();
  vi.stubGlobal("location", new URL("https://preview--ecolet3p.lovable.app/"));
  render(ui);
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(screen.getByText(/Aucun appel/)).toBeVisible();
  expect(fetch).not.toHaveBeenCalled();
  expect(insert).not.toHaveBeenCalled();
});

it.each([true, false])("relit le consentement au retour de l’enregistrement (%s)", async (marketing) => {
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ marketing: !marketing }));
  let done!: (response: { error: null }) => void;
  insert.mockReturnValueOnce(
    new Promise((resolve) => {
      done = resolve;
    }),
  );
  render(
    <InquiryForm
      request={{ type: "callback" }}
      onDone={vi.fn()}
      onChangeChoice={vi.fn()}
      onRefresh={vi.fn()}
    />,
  );
  expect(screen.getByRole("link", { name: "Confidentialité" })).toHaveAttribute(
    "href",
    "/politique-de-confidentialite",
  );
  for (const [name, value] of Object.entries({
    Nom: "Test",
    Prénom: "Essai",
    "Adresse e-mail": "test@example.com",
    Téléphone: "0639980001",
  }))
    fireEvent.change(screen.getByRole("textbox", { name }), { target: { value } });
  fireEvent.click(screen.getByRole("button", { name: "Être rappelé" }));
  expect(insert).toHaveBeenCalledTimes(1);
  expect(window.gtag).not.toHaveBeenCalled();
  expect(insert.mock.calls[0][0].message).not.toContain("ESSAI V5.2");
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ marketing }));
  done({ error: null });
  expect(await screen.findByRole("status")).toHaveTextContent("Demande enregistrée");
  expect(window.gtag).toHaveBeenCalledTimes(marketing ? 1 : 0);
  expect(fetch).not.toHaveBeenCalled();
});
