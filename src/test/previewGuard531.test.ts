import { readFileSync } from "node:fs";
import { afterEach, expect, it, vi } from "vitest";
import { previewFetch, isSitePreview } from "@/lib/sitePreview";
import { syncAnalyticsConsent } from "@/lib/analytics";
import { trackLeadConversion } from "@/lib/trackConversion";
import { exams } from "@/components/preview52/schedule";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

function preview() {
  vi.stubEnv("MODE", "production");
  vi.stubEnv("PROD", true);
  vi.stubEnv("VITE_SUPABASE_URL", undefined);
  vi.stubEnv("VITE_CRM_LEADS_MODE", "live");
  vi.stubGlobal("location", new URL("https://preview--ecolet3p.lovable.app/contact?mode=live"));
}

it.each([
  ["POST", "/rest/v1/contact_requests"],
  ["POST", "/rest/v1/pre_registrations"],
  ["PATCH", "/rest/v1/formation_sessions"],
  ["POST", "/functions/v1/create-alma-payment"],
  ["POST", "/functions/v1/notify-new-appointment"],
  ["POST", "/functions/v1/confirm-appointment"],
  ["POST", "/functions/v1/driving-booking"],
  ["GET", "/rest/v1/exam_results"],
  ["GET", "/functions/v1/exam-results-v2"],
  ["GET", "/storage/v1/object/essai"],
])("bloque %s %s avant le réseau", async (method, path) => {
  preview();
  const send = vi.fn();
  expect(isSitePreview()).toBe(true);
  expect((await previewFetch(send)("https://essai.example.com" + path, { method })).status).toBe(403);
  expect(send).not.toHaveBeenCalled();
});

it.each([
  ["https://ecolet3p.fr/", false],
  ["https://www.ecolet3p.fr/", false],
  ["http://ecolet3p.fr/", true],
  ["https://recette.ecolet3p.fr/?mode=live", true],
])("réserve les dossiers réels aux deux origines publiques (%s)", (url, previewExpected) => {
  preview();
  vi.stubGlobal("location", new URL(url));
  expect(isSitePreview()).toBe(previewExpected);
  vi.stubEnv("VITE_SUPABASE_URL", "https://sqnraqojjyfupblfggub.supabase.co");
  expect(isSitePreview()).toBe(true);
});

it("ne préconnecte pas les aperçus à un projet Supabase fixé dans le HTML", () => {
  const html = new DOMParser().parseFromString(readFileSync("index.html", "utf8"), "text/html");
  const hints = html.querySelectorAll<HTMLLinkElement>('link[rel~="preconnect"], link[rel~="dns-prefetch"]');
  for (const link of hints) {
    expect(new URL(link.href, "https://preview.example").hostname).not.toMatch(/\.supabase\.co$/i);
  }
});

it("conserve l’accès au planning public et aux ressources de la vitrine", async () => {
  preview();
  const send = vi.fn().mockResolvedValue(new Response("[]"));
  await previewFetch(send)("https://essai.example.com/rest/v1/formation_sessions?select=id");
  await previewFetch(send)("/images/formation.jpg");
  expect(send).toHaveBeenCalledTimes(2);
});

it("ne génère aucune conversion sur l’aperçu", () => {
  preview();
  const gtag = vi.fn();
  vi.stubGlobal("gtag", gtag);
  expect(syncAnalyticsConsent()).toBe(false);
  trackLeadConversion(crypto.randomUUID(), {
    firstName: "Clara", lastName: "Martin", email: "clara@domaine.fr", phone: "0612345678",
  });
  expect(gtag).not.toHaveBeenCalled();
});

it("conserve le calendrier francilien de novembre", () => {
  expect(exams[8]).toEqual({ written: "2027-11-16", cutoff: "2027-10-15" });
});

it("maintient la fermeture de l’ancien envoi de confirmation de rendez-vous", () => {
  const config = readFileSync("supabase/config.toml", "utf8");
  const handler = readFileSync("supabase/functions/confirm-appointment/index.ts", "utf8");
  expect(config).toMatch(/\[functions\.confirm-appointment\]\s+verify_jwt\s*=\s*true/);
  expect(handler).toMatch(/Deno\.serve\(\(\) => new Response\(null,\s*\{\s*status:\s*410,/);
  expect(handler).not.toMatch(/\b(?:fetch|import|Resend|sendEmail|Deno\.env)\b/i);
});
