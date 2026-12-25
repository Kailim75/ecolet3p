export const COOKIE_CONSENT_KEY = "t3p_cookie_consent";
export const COOKIE_CONSENT_EVENT = "t3p-cookie-consent-changed";
// Rouvre le bandeau (lien « Gérer les cookies » du pied de page).
export const COOKIE_SETTINGS_OPEN_EVENT = "t3p-cookie-settings-open";

export const openCookieSettings = (): void => {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(COOKIE_SETTINGS_OPEN_EVENT));
};

export interface CookiePreferences {
  essential: boolean;
  analytics: boolean;
  marketing: boolean;
  timestamp?: string;
}

export const defaultCookiePreferences: CookiePreferences = {
  essential: true,
  analytics: false,
  marketing: false,
};

let storageDenied = false;
export const readCookieConsent = (): CookiePreferences | null => {
  if (typeof window === "undefined") return null;

  if (storageDenied) return null;
  try {
    const raw = window.localStorage.getItem(COOKIE_CONSENT_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CookiePreferences>;
    return {
      ...defaultCookiePreferences,
      ...parsed,
      analytics: parsed.analytics === true,
      marketing: parsed.marketing === true,
      essential: true,
    };
  } catch {
    return null;
  }
};

export const persistCookieConsent = (prefs: CookiePreferences): CookiePreferences => {
  const stored: CookiePreferences = {
    ...defaultCookiePreferences,
    ...prefs,
    essential: true,
    timestamp: new Date().toISOString(),
  };

  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(stored));
      storageDenied = false;
    } catch {
      // Ne jamais réutiliser un ancien accord si le retrait ne peut être enregistré.
      storageDenied = true;
      stored.analytics = false;
      stored.marketing = false;
      try { window.localStorage.removeItem(COOKIE_CONSENT_KEY); } catch { /* Stockage interdit */ }
    }
    window.dispatchEvent(new CustomEvent(COOKIE_CONSENT_EVENT, { detail: stored }));
  }

  return stored;
};

export const hasTrackingConsent = (prefs?: CookiePreferences | null): boolean => {
  const consent = prefs ?? readCookieConsent();
  return Boolean(consent?.analytics || consent?.marketing);
};

// Un bandeau inséré entre la photo et la première session doit apparaître
// dès le premier rendu pour ne pas déplacer un bouton en cours de lecture.
export function inlineConsent() {
  return typeof window.matchMedia === "function" && !!document.querySelector("[data-consent-slot]") &&
    window.matchMedia("(max-width:940px) and (max-height:820px), (min-width:941px) and (max-height:690px)").matches;
}
