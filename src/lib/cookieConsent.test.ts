import { afterEach, expect, it, vi } from "vitest";
import { COOKIE_CONSENT_KEY, persistCookieConsent, readCookieConsent } from "./cookieConsent";

afterEach(() => {
  vi.restoreAllMocks();
  localStorage.clear();
});
const allow = { essential: true, analytics: true, marketing: true };

it("n’autorise jamais une balise sur une valeur texte", () => {
  localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ analytics: "false", marketing: "1" }));
  expect(readCookieConsent()).toEqual({ essential: true, analytics: false, marketing: false });
});

it("laisse le planning accessible si le navigateur refuse tout stockage", () => {
  const blocked = () => { throw new DOMException("Accès refusé", "SecurityError"); };
  vi.spyOn(Storage.prototype, "getItem").mockImplementation(blocked);
  vi.spyOn(Storage.prototype, "setItem").mockImplementation(blocked);
  vi.spyOn(Storage.prototype, "removeItem").mockImplementation(blocked);
  expect(readCookieConsent()).toBeNull();
  expect(persistCookieConsent(allow)).toMatchObject({ analytics: false, marketing: false });
  expect(readCookieConsent()).toBeNull();
  vi.restoreAllMocks();
  expect(persistCookieConsent(allow)).toMatchObject(allow);
  expect(readCookieConsent()).toMatchObject(allow);
});
