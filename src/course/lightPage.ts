import { bindCourseOverview } from "./courseOverview";
import { bindMobileHelp } from "@/components/layout/mobileHelpEvents";
import type { Project } from "@/components/preview52/types";
import { withCampaign } from "@/components/formations/courseLinks";
import { message } from "@/components/preview52/contactMessage";
import { analytics, initGA, publicPagePath, syncAnalyticsConsent, trackPageView } from "@/lib/analytics";
import { COOKIE_CONSENT_EVENT } from "@/lib/cookieConsent";
import { isSitePreview, siteLeadMode } from "@/lib/sitePreview";
import { installMenu } from "./lightMenu";
import { installConsent } from "./lightConsent";

export function fragment(name: string) {
  const template = document.getElementById("course-" + name) as HTMLTemplateElement;
  return document.importNode(template.content.firstElementChild!, true) as HTMLElement;
}

// Même gestion des contacts, du consentement et de la barre mobile sur
// les pages prérendues. Aucun chargement de React pour le premier écran.
export function lightPage(project?: Project) {
  const root = document.getElementById("root")!;
  const dock = fragment("dock");
  document.querySelector(".vr-contacts")!.append(fragment("reminder"));
  root.append(dock);
  if (root.querySelector(".co-page")) bindCourseOverview();
  contacts(root);
  const help = dock.querySelector<HTMLDetailsElement>(".mobile-help");
  if (help) bindMobileHelp(help);
  installMenu();
  installConsent();

  function notice(text: string, persistent = false) {
    const hint = document.createElement("p");
    hint.className = persistent ? "vr-network" : "vr-loading";
    hint.role = "status";
    hint.textContent = text;
    root.append(hint);
    if (!persistent) setTimeout(() => hint.remove(), 4000);
    return hint;
  }

  function contacts(parent: HTMLElement) {
    parent.querySelectorAll<HTMLAnchorElement>("[data-contact]").forEach(link => {
      const call = link.dataset.contact === "call";
      if (siteLeadMode() !== "live") {
        const button = document.createElement("button");
        button.type = "button";
        button.setAttribute("aria-label", link.getAttribute("aria-label")!);
        button.className = link.className;
        button.append(...link.childNodes);
        button.onclick = () => notice("Essai privé. Aucun appel ni message envoyé.");
        link.replaceWith(button);
        return;
      }
      link.classList.add("v6-contact");
      if (!call) link.href = "https://wa.me/33783787663?text=" + encodeURIComponent(message(project));
      link.addEventListener("click", () => {
        if (!call) analytics.trackCTAClick("Ouvrir WhatsApp", "V6");
      });
    });
    if (location.search) parent.querySelectorAll<HTMLAnchorElement>('a[href^="/"]').forEach(link => {
      if (link.closest(".contact-page #formulaire")) return; // Géré par le formulaire React.
      const url = link.getAttribute("href")!;
      if (!url.startsWith("//")) link.setAttribute("href", withCampaign(url, location.search));
    });
  }

  let observer: IntersectionObserver | undefined;
  function updateDock(button?: HTMLElement) {
    observer?.disconnect();
    dock.classList.remove("vr-inview");
    if (!button || !("IntersectionObserver" in window)) return;
    observer = new IntersectionObserver(([entry]) => {
      dock.classList.toggle("vr-inview", entry.intersectionRatio >= 0.99);
    }, { rootMargin: "-78px 0px -70px", threshold: [0, 0.99, 1] });
    observer.observe(button);
  }

  const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]') ?? document.createElement("meta");
  robots.name = "robots";
  robots.content = isSitePreview() || root.hasAttribute("data-noindex") ? "noindex,nofollow" : "index, follow";
  if (!robots.isConnected) document.head.append(robots);
  const sensitive = /^\/(?:unsubscribe|resultats|ma-carte-professionnelle)\/?$/.test(location.pathname);
  if (!sensitive) initGA();
  window.addEventListener(COOKIE_CONSENT_EVENT, () => {
    if (!sensitive && syncAnalyticsConsent()) window.location.reload();
  });
  const viewPage = () => !sensitive && trackPageView(publicPagePath(location.pathname, location.search, location.hash), document.title);
  requestAnimationFrame(viewPage);
  window.addEventListener("hashchange", viewPage);

  return { root, dock, updateDock, notice, contacts };
}
