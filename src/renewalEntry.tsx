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
import { mobilitySchedule, validMobilityDate, mobilityCategory } from "./course/mobilitySchedule";
import { activeProject, legacyMobilityLink, withCampaign } from "./components/formations/courseLinks";
import { message } from "./components/preview52/contactMessage";
import { examDate, examSchedule } from "./course/examSchedule";
import { available } from "./components/formations/catalogueOffer";
import rates from "./data/tarifs.json";
import "./components/formations/InitialFormation.css";
import "./components/formations/InitialProgram.css";
import { fetchPublicSessions, publicLocation, publicHours, spotsLeft } from "./lib/publicSessions";
import { analytics, initGA, publicPagePath, syncAnalyticsConsent, trackPageView } from "./lib/analytics";
import { COOKIE_CONSENT_EVENT } from "./lib/cookieConsent";
import { isSitePreview, siteLeadMode } from "./lib/sitePreview";

// En accès direct, le HTML est déjà complet. Brancher uniquement les commandes
// et la liste vivante. Les formulaires React sont chargés à la demande.
function currentCourse() {
  const legacy = legacyMobilityLink(location.pathname, location.search, location.hash);
  if (legacy) location.replace(legacy);
  const project = activeProject(location.pathname, location.pathname.startsWith("/passerelles/") ? location.search : "");
  if (!project || (project.kind !== "renew" && project.kind !== "bridge" && project.kind !== "mobility")) throw new Error("Fiche sans métier");
  return project;
}
const project = currentCourse();
const { job } = project;
const bridge = project.kind === "bridge";
const mobility = project.kind === "mobility";
const sector = mobility ? project.sector : undefined;
const chooser = mobility && !sector;
const category = mobility ? mobilityCategory : (bridge ? "passerelle-" : "continue-") + job;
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
  if (typeof request === "object" && (bridge ? !available(request)
    : !spotsLeft(request) || !(sector ? validMobilityDate(request, sector) : validRenewalDate(request, category)))) {
    void read();
    return;
  }
  busy = true;
  const loading = notice("Ouverture du formulaire…", true);
  try {
    const { showDialog } = await import("./course/CourseDialog");
    showDialog(project, request, trigger, () => { busy = false; });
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
      button.className = link.className;
      button.append(...link.childNodes);
      button.onclick = () => notice("Essai privé. Aucun appel ni message envoyé.");
      link.replaceWith(button);
      return;
    }
    link.classList.add("v6-contact");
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
if (bridge) {
  const quote = fragment("quote");
  quote.onclick = () => void openForm("quote", quote);
  document.querySelector('#en-ligne a[href="/contact"]')?.replaceWith(quote);
  const wide = matchMedia("(min-width: 768px)");
  const displayProgram = () => document.querySelectorAll<HTMLDetailsElement>("#programme details.ip-item")
    .forEach(item => { if (item.open !== wide.matches) item.open = wide.matches; });
  displayProgram();
  wide.addEventListener("change", displayProgram);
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
  const status = error ? "error" : "ready";
  const schedule = bridge ? examSchedule("bridge", job, rows, error)
    : sector ? mobilitySchedule(sector, rows, status) : renewalSchedule(job, rows, status);
  const { sessions: dates, next, unavailable, action } = schedule;
  const reserved = "reserved" in schedule && schedule.reserved;
  const area = document.createElement("div");
  for (const row of dates) {
    const card = fragment("date");
    const count = spotsLeft(row);
    const exam = bridge ? examDate(row) : undefined;
    if (row === reserved) card.id = "session-cma";
    if (exam || row === next) card.querySelector(".vr-label")!.textContent = exam?.label ?? "Prochaine session";
    card.querySelector("h2")!.textContent = exam?.date ?? period(row);
    const capacity = card.querySelector(".vr-available")!;
    const [hours, place] = card.querySelectorAll(".vr-time span");
    hours.textContent = publicHours(row).replace(/0?(\d{1,2}):(\d{2})/g, "$1 h $2").replace(/\s*\/\s*/, " et ");
    place.textContent = publicLocation(row);
    if (count) {
      capacity.textContent = count === 1 ? "1 place disponible" : count + " places disponibles";
      const book = card.querySelector("button")!;
      if (exam?.registered) {
        capacity.className = "vr-full";
        capacity.textContent = "Inscriptions à l’écrit closes";
        book.querySelector("span")!.textContent = "Déjà inscrit à l’écrit";
        card.querySelector(".vr-action p")!.textContent = "Confirmation CMA nécessaire";
      } else if (exam?.cutoff) {
        const cutoff = document.createElement("p");
        cutoff.textContent = exam.cutoff;
        card.querySelector(".vr-time")!.append(cutoff);
      }
      if (exam && exam.rate !== rates.passerelle) {
        const info = document.createElement("p");
        info.textContent = "Tarif particulier à vérifier avec l’école.";
        book.parentElement!.append(info);
      }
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
    const heading = status.querySelector("h2")!;
    heading.textContent = unavailable ? (bridge ? "Planning indisponible" : "Planning à vérifier")
      : reserved ? "Pas encore inscrit à l’écrit ?"
      : dates.length ? (bridge ? "Toutes les sessions sont complètes" : "Recevez les dates suivantes")
      : "Aucune session publiée pour le moment.";
    if (unavailable) status.querySelector("p")!.textContent = "Réessayez ou appelez l’école pour vérifier les dates et le tarif.";
    else status.querySelector("[data-contact]")!.remove();
    if (bridge && dates.length) {
      const links = fragment("registered");
      if (!reserved) links.querySelector("a")!.remove();
      heading.parentElement!.append(links);
    }
    bind(status.querySelector("button")!);
    if (bridge) area.prepend(status);
    else area.append(status);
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
    fallback.textContent = bridge ? "Voir les dates" : "Choisir une date";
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
  if (chooser || pending) return;
  pending = true;
  const request = fetchPublicSessions({ category });
  const showLoading = () => {
    const loading = fragment("loading");
    contacts(loading);
    sessions.replaceChildren(loading);
    if (lastRead) {
      updateDock();
      fallback.textContent = "Les dates";
      dock.querySelector(".vr-go")!.replaceWith(fallback);
    }
  };
  // La première carte HTML propose déjà le contact. Éviter de la remplacer
  // deux fois en cas de réponse rapide. Une relance invalide les anciens choix.
  let timer: number | undefined;
  if (!background) {
    if ((bridge || mobility) && !lastRead) timer = window.setTimeout(showLoading, 180);
    else showLoading();
  }
  try {
    showDates(await request);
  } catch {
    showDates([], true);
  } finally {
    window.clearTimeout(timer);
    lastRead = Date.now();
    pending = false;
  }
}
// Laisser le navigateur traiter le premier affichage et les gestes sur le
// menu avant le calcul des dates. Le lien de contact est déjà utilisable.
const firstRead = new Promise<void>(resolve => {
  window.setTimeout(() => resolve(read()), 0);
});
if ((bridge || mobility) && /^#(sessions|tarifs|programme|en-ligne|acces|questions|secteurs)$/.test(location.hash)) {
  // La hauteur change quand arrivent les polices et le planning. Aligner une
  // seule fois, sans déplacer un visiteur qui a déjà commencé à naviguer.
  const hash = location.hash;
  const controller = new AbortController();
  const cancel = () => controller.abort();
  for (const type of ["pointerdown", "keydown", "wheel", "touchstart", "hashchange", "pagehide"])
    window.addEventListener(type, cancel, { signal: controller.signal, passive: true });
  const loaded = document.readyState === "complete" ? Promise.resolve()
    : new Promise<void>(resolve => window.addEventListener("load", () => resolve(), { once: true }));
  void Promise.all([firstRead, loaded]).then(() => document.fonts.ready).then(() => {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!controller.signal.aborted && location.hash === hash)
        document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant" });
      cancel();
    }));
  });
}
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
