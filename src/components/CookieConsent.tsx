import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation } from "react-router-dom";
import { Cookie, X, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  COOKIE_SETTINGS_OPEN_EVENT,
  inlineConsent,
  defaultCookiePreferences,
  persistCookieConsent,
  readCookieConsent,
  type CookiePreferences,
} from "@/lib/cookieConsent";

const CookieConsent = ({ template = false }: { template?: boolean }) => {
  const { pathname } = useLocation();
  const renewal = template || !/^\/(?:admin|logo-|charte-graphique)/.test(pathname);
  const [isVisible, setIsVisible] = useState(template);
  const [showDetails, setShowDetails] = useState(template);
  const [preferences, setPreferences] = useState<CookiePreferences>(defaultCookiePreferences);

  useEffect(() => {
    const consent = readCookieConsent();
    if (consent) {
      setPreferences(consent);
    } else {
      if (inlineConsent()) { setIsVisible(true); return; }
      const timer = setTimeout(() => { if (!readCookieConsent()) setIsVisible(true); }, 1200);
      return () => clearTimeout(timer);
    }
  }, []);

  // « Gérer les cookies » (pied de page) : rouvre le bandeau sur le choix en cours, détails affichés.
  useEffect(() => {
    const open = () => {
      setPreferences(readCookieConsent() ?? defaultCookiePreferences);
      setShowDetails(true);
      setIsVisible(true);
    };
    window.addEventListener(COOKIE_SETTINGS_OPEN_EVENT, open);
    return () => window.removeEventListener(COOKIE_SETTINGS_OPEN_EVENT, open);
  }, []);

  const saveConsent = (prefs: CookiePreferences) => {
    persistCookieConsent(prefs);
    setIsVisible(false);
    setShowDetails(false);
  };

  const acceptAll = () => saveConsent({ essential: true, analytics: true, marketing: true });
  const acceptEssential = () => saveConsent({ essential: true, analytics: false, marketing: false });
  const saveCustom = () => saveConsent(preferences);
  // Fermer sans choisir vaut refus ; rouvert depuis « Gérer les cookies », fermer garde le choix en cours.
  const close = () => {
    if (readCookieConsent()) {
      setIsVisible(false);
      setShowDetails(false);
    } else {
      acceptEssential();
    }
  };

  if (!isVisible) return null;

  const panel = (
    <div
      data-renew-consent={renewal ? "true" : undefined}
      role="region" aria-label="Vos choix de cookies"
      className="fixed inset-x-0 bottom-0 z-50 p-3 md:left-auto md:right-4 md:bottom-4 md:max-w-[440px] md:p-0 animate-fade-in-up"
      style={{ animationDuration: "0.3s" }}
    >
      <div className="container-custom max-md:px-0 md:max-w-none md:px-0">
        <div className="bg-card border border-border rounded-2xl shadow-2xl p-4 md:p-5 relative overflow-x-hidden overflow-y-auto max-h-[calc(100dvh-1.5rem)]">
          <div className="consent-panel relative z-10">
            <div className="consent-info flex items-start gap-3 mb-3">
              <div className="shrink-0 hidden md:flex w-10 h-10 rounded-xl bg-primary/8 items-center justify-center">
                <Cookie className="w-5 h-5 text-primary" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm md:text-base font-bold text-primary mb-1">
                  {renewal ? "Vos choix de cookies" : "🍪 Nous respectons votre vie privée"}
                </h3>
                <p className="text-muted-foreground text-xs md:text-sm leading-relaxed">
                  {renewal ? "Cookies Google pour mesurer les visites et les demandes issues des annonces."
                    : "Nous n'activons l'analytics qu'après votre accord."}{" "}
                  <Link to="/politique-de-confidentialite" className="text-primary hover:text-accent font-semibold underline">
                    En savoir plus
                  </Link>
                </p>
              </div>
              <button onClick={close} className="text-muted-foreground hover:text-primary transition-colors p-1" aria-label="Fermer">
                <X className="w-5 h-5" />
              </button>
            </div>

            {showDetails && (
              <div data-consent-details="" className="py-4 border-t border-b border-border my-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-primary text-sm">Cookies essentiels</p>
                    <p className="text-xs text-muted-foreground">Nécessaires au fonctionnement du site</p>
                  </div>
                  <div className="flex items-center gap-2 text-primary">
                    <Check className="w-4 h-4" />
                    <span className="text-xs font-medium">Toujours actifs</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-primary text-sm">Cookies analytiques</p>
                    <p className="text-xs text-muted-foreground">Mesure d'audience (Google Analytics)</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" aria-label="Cookies analytiques" checked={preferences.analytics} onChange={(e) => setPreferences(prev => ({ ...prev, analytics: e.target.checked }))} className="sr-only peer" />
                    <div className="w-11 h-6 bg-muted rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
                  </label>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-semibold text-primary text-sm">Cookies marketing</p>
                    <p className="text-xs text-muted-foreground">Google Ads : mesure des demandes et publicité</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input type="checkbox" aria-label="Cookies marketing" checked={preferences.marketing} onChange={(e) => setPreferences(prev => ({ ...prev, marketing: e.target.checked }))} className="sr-only peer" />
                    <div className="w-11 h-6 bg-muted rounded-full peer peer-checked:bg-primary transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-5" />
                  </label>
                </div>
              </div>
            )}

            <div className="consent-actions flex flex-col gap-2.5">
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {showDetails ? (
                  <Button onClick={saveCustom} className="btn-secondary text-xs px-4 py-2.5 w-full min-h-[44px]">
                    Enregistrer
                  </Button>
                ) : (
                  <Button
                    onClick={acceptEssential}
                    variant="outline"
                    className="border border-border text-foreground hover:bg-muted text-xs px-4 py-2.5 font-semibold w-full min-h-[44px]"
                  >
                    {renewal ? "Tout refuser" : "Continuer sans analytics"}
                  </Button>
                )}
                <Button onClick={acceptAll} className="btn-primary text-xs px-6 py-2.5 w-full min-h-[44px]">
                  {renewal ? "Tout accepter" : "✓ Tout accepter"}
                </Button>
              </div>
              <button
                aria-expanded={showDetails}
                onClick={() => setShowDetails(!showDetails)}
                className="text-xs font-semibold text-primary hover:text-accent transition-colors underline text-center"
              >
                {showDetails ? "Masquer" : "Personnaliser"}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
  // Sur un écran court la barre reste dans le flux. Le panneau détaillé
  // reste accessible depuis le pied de page, quelle que soit la position.
  const slot = !template && typeof document !== "undefined" && document.querySelector("[data-consent-slot]");
  return slot ? createPortal(panel, slot) : panel;
};

export default CookieConsent;
