import "./siteBootstrap";
import "./course/renewalStart.css";
import "./components/layout/HomeFooter.css";
import "./components/preview52/fonts.css";
import "./components/formations/Renewal.css";
import { installMenu } from "./course/lightMenu";
import { installConsent } from "./course/lightConsent";
import type { Request } from "./course/CourseDialog";
import { period, renewalSchedule } from "./course/renewalSchedule";
import { validRenewalDate } from "./components/formations/renewalDates";
import { activeProject, withCampaign } from "./components/formations/courseLinks";
import { message } from "./components/preview52/contactMessage";
import { renewalInfo, renewalJob } from "./data/renewals";
import { fetchPublicSessions, publicLocation, publicHours, spotsLeft } from "./lib/publicSessions";
import { analytics, initGA, publicPagePath, syncAnalyticsConsent, trackPageView } from "./lib/analytics";
import { COOKIE_CONSENT_EVENT } from "./lib/cookieConsent";
import { isSitePreview, siteLeadMode } from "./lib/sitePreview";

// En accès direct, le HTML est déjà complet. Brancher uniquement les commandes
// et la liste vivante. Les formulaires React sont chargés à la demande.
const job = renewalJob(location.pathname)!;
const { category, path } = renewalInfo(job);
const project = activeProject(path, "");
const sessions = document.getElementById("sessions")!;
const root = document.getElementById("root")!;
function fragment(name: string) {
  const template = document.getElementById("course-" + name) as HTMLTemplateElement;
  return document.importNode(template.content.firstElementChild!, true) as HTMLElement;
}

function notice(text: string, persistent = false) {
  const hint = document.createElement("p");
  hint.className = persistent ? "vr-network" : "vr-loading";
  hint.role = "status";
  hint.textContent = text;
  root.append(hint);
  if (!persistent) setTimeout(() => hint.remove(), 4000);
  return hint;
}

let busy = false;
async function openForm(request: Request, trigger: HTMLElement) {
  if (busy) return;
  if (typeof request === "object" && (!validRenewalDate(request, category) || !spotsLeft(request))) {
    void read();
    return;
  }
  busy = true;
  const loading = notice("Ouverture du formulaire…", true);
  try {
    const { showDialog } = await import("./course/CourseDialog");
    showDialog(job, request, trigger, () => { busy = false; });
  } catch {
    busy = false;
    notice("Ouverture impossible. Réessayez ou appelez le 01 88 75 05 55.");
  } finally {
    loading.remove();
  }
}

function contacts(parent: HTMLElement) {
  parent.querySelectorAll<HTMLAnchorElement>("[data-contact]").forEach(link => {
    const call = link.dataset.contact === "call";
    if (siteLeadMode() !== "live") {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("aria-label", link.getAttribute("aria-label")!);
      button.append(...link.childNodes);
      button.onclick = () => notice("Essai privé. Aucun appel ni message envoyé.");
      link.replaceWith(button);
      return;
    }
    link.className = "v6-contact";
    if (!call) link.href = "https://wa.me/33783787663?text=" + encodeURIComponent(message(project));
    link.addEventListener("click", () => {
      if (call) analytics.trackPhoneClick();
      else analytics.trackCTAClick("Ouvrir WhatsApp", "V6");
    });
  });
  if (location.search) parent.querySelectorAll<HTMLAnchorElement>('a[href^="/"]').forEach(link => {
    const url = link.getAttribute("href")!;
    if (!url.startsWith("//")) link.setAttribute("href", withCampaign(url, location.search));
  });
}

const dock = fragment("dock");
const fallback = dock.querySelector<HTMLAnchorElement>(".vr-go")!;
const reminder = fragment("reminder");
document.querySelector(".vr-contacts")!.append(reminder);
if (document.getElementById("course-alma")) {
  const alma = fragment("alma");
  alma.onclick = () => void openForm("payment", alma);
  document.querySelector('#tarifs a[href="/paiement"]')?.replaceWith(alma);
}
root.append(dock);
contacts(root);
installMenu();
installConsent();
root.addEventListener("click", event => {
  const link = event.target instanceof Element && event.target.closest<HTMLAnchorElement>('a[aria-haspopup="dialog"]');
  if (!link || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
  event.preventDefault();
  void openForm("callback", link.closest("#menu-mobile") ? document.querySelector<HTMLElement>('[aria-controls="menu-mobile"]')! : link);
});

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

function showDates(rows: Awaited<ReturnType<typeof fetchPublicSessions>>, error = false) {
  const { sessions: dates, next, unavailable, action } = renewalSchedule(job, rows, error ? "error" : "ready");
  const area = document.createElement("div");
  for (const row of dates) {
    const card = fragment("date");
    const count = spotsLeft(row);
    if (row === next) card.querySelector(".vr-label")!.textContent = "Prochaine session";
    card.querySelector("h2")!.textContent = period(row);
    const capacity = card.querySelector(".vr-available")!;
    const [hours, place] = card.querySelectorAll(".vr-time span");
    hours.textContent = publicHours(row).replace(/0?(\d{1,2}):(\d{2})/g, "$1 h $2").replace(/\s*\/\s*/, " et ");
    place.textContent = publicLocation(row);
    if (count) {
      capacity.textContent = count === 1 ? "1 place disponible" : count + " places disponibles";
      const book = card.querySelector("button")!;
      book.onclick = () => void openForm(row, book);
    } else {
      capacity.className = "vr-full";
      capacity.textContent = "Session complète";
      card.querySelector(".vr-action")!.remove();
    }
    area.append(card);
  }
  function bind(button: HTMLButtonElement) {
    button.querySelector("span")!.textContent = action;
    if (unavailable && !next) button.removeAttribute("aria-haspopup");
    button.onclick = () => next || !unavailable ? void openForm(next ?? "alert", button) : void read();
  }
  if (!next) {
    const status = fragment("empty");
    status.querySelector("h2")!.textContent = unavailable ? "Planning à vérifier" :
      dates.length ? "Recevez les dates suivantes" : "Aucune session publiée pour le moment.";
    if (unavailable) status.querySelector("p")!.textContent = "Réessayez ou appelez l’école pour vérifier les dates et le tarif.";
    else status.querySelector("[data-contact]")!.remove();
    bind(status.querySelector("button")!);
    area.append(status);
  } else {
    const alternate = fragment("other");
    const button = alternate.querySelector("button")!;
    if (unavailable) button.replaceWith("Pour les autres dates, vérifiez les conditions auprès de l’école. ");
    else button.onclick = () => void openForm("alert", button);
    area.append(alternate);
  }
  contacts(area);
  sessions.replaceChildren(...area.childNodes);
  const primary = sessions.querySelector<HTMLButtonElement>(".vr-go")!;
  if (next && dates.length > 1) {
    fallback.textContent = "Choisir une date";
    dock.querySelector(".vr-go")!.replaceWith(fallback);
  } else {
    const button = primary.cloneNode(true) as HTMLButtonElement;
    bind(button);
    dock.querySelector(".vr-go")!.replaceWith(button);
  }
  updateDock(primary);
}

let pending = false;
let lastRead = 0;
async function read(background = false) {
  if (pending) return;
  pending = true;
  if (!background) {
    const loading = fragment("loading");
    contacts(loading);
    sessions.replaceChildren(loading);
    updateDock();
    fallback.textContent = "Les dates";
    dock.querySelector(".vr-go")!.replaceWith(fallback);
  }
  try {
    showDates(await fetchPublicSessions({ category }));
  } catch {
    showDates([], true);
  } finally {
    lastRead = Date.now();
    pending = false;
  }
}
void read();
const resume = () => {
  if (!document.hidden && Date.now() - lastRead >= 30_000) void read(true);
};
window.setInterval(resume, 120_000);
document.addEventListener("visibilitychange", resume);
window.addEventListener("focus", resume);
window.addEventListener("pageshow", event => {
  if (!event.persisted) return;
  if (syncAnalyticsConsent()) window.location.reload();
  else void read(true);
});
let offline: HTMLElement | undefined;
function network() {
  offline?.remove();
  if (!navigator.onLine) offline = notice("Connexion interrompue. Vérifiez les places auprès de l’école.", true);
  else void read(true);
}
window.addEventListener("online", network);
window.addEventListener("offline", network);
if (!navigator.onLine) network();

const robots = document.querySelector<HTMLMetaElement>('meta[name="robots"]') ?? document.createElement("meta");
robots.name = "robots";
robots.content = isSitePreview() ? "noindex,nofollow" : "index, follow";
if (!robots.isConnected) document.head.append(robots);
initGA();
window.addEventListener(COOKIE_CONSENT_EVENT, () => {
  if (syncAnalyticsConsent()) window.location.reload();
});
const viewPage = () => trackPageView(publicPagePath(location.pathname, location.search, location.hash), document.title);
requestAnimationFrame(viewPage);
window.addEventListener("hashchange", viewPage);
