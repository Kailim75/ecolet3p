import {
  COOKIE_SETTINGS_OPEN_EVENT,
  inlineConsent,
  defaultCookiePreferences,
  persistCookieConsent,
  readCookieConsent,
  type CookiePreferences,
} from "@/lib/cookieConsent";

// Le modèle reste inerte jusqu’à la première ouverture. La gestion des balises
// reste assurée par l’écouteur existant de COOKIE_CONSENT_EVENT.
export function installConsent(): void {
  const template = document.querySelector<HTMLTemplateElement>("template#course-consent");
  if (!template || template.dataset.installed) return;
  template.dataset.installed = "true";
  let banner: HTMLElement | undefined;
  let timer: number | undefined;

  function open(expanded: boolean) {
    window.clearTimeout(timer);
    const current = readCookieConsent();
    if (!expanded && current) return;
    const source = template.content.querySelector<HTMLElement>("[data-renew-consent]");
    if (!source) return;
    const panel = document.importNode(source, true);
    const details = panel.querySelector<HTMLElement>("[data-consent-details]")!;
    const analytics = panel.querySelector<HTMLInputElement>('input[aria-label="Cookies analytiques"]')!;
    const marketing = panel.querySelector<HTMLInputElement>('input[aria-label="Cookies marketing"]')!;
    const toggle = panel.querySelector<HTMLButtonElement>("button[aria-expanded]")!;
    const close = panel.querySelector<HTMLButtonElement>('button[aria-label="Fermer"]')!;
    const [choice, accept] = panel.querySelectorAll<HTMLButtonElement>(".grid button");
    const saveClass = choice.className;
    const prefs = current ?? defaultCookiePreferences;
    analytics.checked = prefs.analytics;
    marketing.checked = prefs.marketing;

    function display(show: boolean) {
      details.hidden = !show;
      toggle.setAttribute("aria-expanded", String(show));
      toggle.textContent = show ? "Masquer" : "Personnaliser";
      choice.textContent = show ? "Enregistrer" : "Tout refuser";
      choice.className = show ? saveClass :
        "inline-flex items-center justify-center rounded-md transition-colors border border-border text-foreground hover:bg-muted text-xs px-4 py-2.5 font-semibold w-full min-h-[44px]";
    }
    function hide() {
      panel.remove();
      banner = undefined;
    }
    function save(value: CookiePreferences) {
      persistCookieConsent(value);
      hide();
    }
    toggle.onclick = () => display(details.hidden === true);
    choice.onclick = () => save(details.hidden ? defaultCookiePreferences :
      { essential: true, analytics: analytics.checked, marketing: marketing.checked });
    accept.onclick = () => save({ essential: true, analytics: true, marketing: true });
    close.onclick = () => readCookieConsent() ? hide() : save(defaultCookiePreferences);
    display(expanded);
    banner?.remove();
    banner = panel;
    (document.querySelector("[data-consent-slot]") ?? document.body).append(panel);
  }

  window.addEventListener(COOKIE_SETTINGS_OPEN_EVENT, () => open(true));
  window.addEventListener("pageshow", event => {
    if (!event.persisted) return;
    if (!readCookieConsent()) open(false);
    else { banner?.remove(); banner = undefined; }
  });
  if (!readCookieConsent()) {
    if (inlineConsent()) open(false);
    else timer = window.setTimeout(() => open(false), 1200);
  }
}
