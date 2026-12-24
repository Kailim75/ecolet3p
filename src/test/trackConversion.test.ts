import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { trackLeadConversion } from "@/lib/trackConversion";
import { COOKIE_CONSENT_KEY } from "@/lib/cookieConsent";

// La suite dédiée à l’aperçu vérifie le blocage des conversions. Ici, on reproduit
// l’origine publique dans le DOM de test, sans chargement de ressources externes.
beforeEach(() => {
  vi.stubEnv("MODE", "production");
  vi.stubEnv("PROD", true);
  vi.stubEnv("VITE_SUPABASE_URL", undefined);
  vi.stubEnv("VITE_CRM_LEADS_MODE", "live");
  vi.stubGlobal("location", new URL("https://ecolet3p.fr/"));
});
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); });

describe("Google Ads lead conversion", () => {
  const gtag = vi.fn();
  const contact = { firstName: "Clara", lastName: "Testard", email: "clara@domaine.fr", phone: "0612345678" };
  let id: string;
  beforeEach(() => {
    id = crypto.randomUUID();
    localStorage.clear();
    window.gtag = gtag;
    gtag.mockClear();
  });
  const consent = (marketing: boolean, analytics = false) =>
    localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ essential: true, marketing, analytics }));

  it("reports one event with the requested account, label, value and currency", () => {
    consent(true);
    trackLeadConversion(id, contact);
    expect(gtag.mock.calls).toEqual([["event", "conversion", {
      send_to: "AW-18546542995/etILCIrlgq8dEJOT14tF", transaction_id: id, value: 1.0, currency: "EUR",
    }]]);
  });
  it.each([
    { firstName: "tEsT TECHNIQUE" }, { lastName: "NE  PAS TRAITER" },
    { lastName: "Essai–Mobile" }, { firstName: "TEST" },
    { email: "essai+1@Example.COM  " }, { email: "camille@qa.example.org" },
    { email: "camille@example.net" }, { email: "testads12112026@domaine.fr" },
    { phone: "06 39 98 00 64" }, { phone: "+33 (0)6.39.98.00.06" }, { phone: "0033 6 39 98 00 99" },
  ])("exclut le marqueur d'essai %j même avec le marketing activé", (fields) => {
    consent(true);
    trackLeadConversion(id, { ...contact, ...fields });
    expect(gtag).not.toHaveBeenCalled();
  });
  it("bloque une répétition et distingue deux demandes du même visiteur", () => {
    consent(true);
    const second = crypto.randomUUID();
    trackLeadConversion(id, contact);
    trackLeadConversion(id.toUpperCase(), contact);
    trackLeadConversion(second, contact);
    trackLeadConversion(id, contact);
    expect(gtag.mock.calls.map((call) => call[2].transaction_id)).toEqual([id, second]);
  });
  it("ne transmet jamais un identifiant manquant ou contenant des coordonnées", () => {
    consent(true);
    for (const invalid of ["", "undefined", contact.email, contact.phone]) {
      trackLeadConversion(invalid, contact);
    }
    expect(gtag).not.toHaveBeenCalled();
  });
  it("ne renvoie pas une conversion si la balise déjà appelée échoue", () => {
    consent(true);
    gtag.mockImplementationOnce(() => { throw new Error("Tag indisponible"); });
    expect(() => trackLeadConversion(id, contact)).toThrow();
    trackLeadConversion(id, contact);
    expect(gtag).toHaveBeenCalledTimes(1);
  });
  it("does not report when the tag is absent", () => {
    consent(true);
    vi.stubGlobal("gtag", undefined);
    expect(() => trackLeadConversion(id, contact)).not.toThrow();
    expect(gtag).not.toHaveBeenCalled();
  });
  it("does not report without a saved marketing choice", () => {
    trackLeadConversion(id, contact);
    expect(gtag).not.toHaveBeenCalled();
  });
  it("analytics acceptance alone never permits advertising conversion", () => {
    consent(false, true);
    trackLeadConversion(id, contact);
    expect(gtag).not.toHaveBeenCalled();
  });
  it("checks withdrawal even when gtag remains available", () => {
    consent(true);
    trackLeadConversion(id, contact);
    consent(false);
    trackLeadConversion(crypto.randomUUID(), contact);
    expect(gtag).toHaveBeenCalledTimes(1);
  });
  it("is safe outside the browser", () => {
    vi.stubGlobal("window", undefined);
    expect(() => trackLeadConversion(id, contact)).not.toThrow();
    expect(gtag).not.toHaveBeenCalled();
  });
});