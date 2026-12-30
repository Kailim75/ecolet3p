import { catalogueDates, selectedOfferId } from "./dates";
import { requiresCma } from "../formations/catalogueOffer";
import { courseLabel } from "../formations/courseLinks";
import { deadline, sessionProject } from "../preview52/schedule";
import { period } from "@/course/renewalSchedule";
import rates from "@/data/tarifs.json";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import {
  courseDuration, fetchPublicSessions, publicHours, publicLocation, publicPrice,
  publicTitle, spotsLeft, type PublicSession,
} from "@/lib/publicSessions";

export type CatalogueAction =
  | { type: "register" | "payment"; id: string }
  | { type: "place"; row: PublicSession }
  | { type: "callback"; id: string; row?: PublicSession };

function element<K extends keyof HTMLElementTagNameMap>(tag: K, text = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  return node;
}

const weekday = new Intl.DateTimeFormat("fr-FR", { weekday: "long", timeZone: "UTC" });
const month = new Intl.DateTimeFormat("fr-FR", { month: "short", timeZone: "UTC" });

function dateRow(row: PublicSession, now: Date) {
  const article = element("article");
  article.dataset.session = row.id;
  const start = new Date(row.start_date);
  const end = row.end_date ? new Date(row.end_date) : start;
  const twoDays = end.getTime() - start.getTime() === 86400000;
  const dates = period(row);
  const title = courseLabel(publicTitle(row));
  const project = sessionProject(row);
  const renewal = project?.kind === "renew";
  const duration = renewal ? rates.dureeContinueHeures + " h en salle" : courseDuration(row, project?.sector);
  const rhythm = row.web_mode === "distance" ? "À distance" : Number.parseInt(row.start_time, 10) >= 17 ? "Soirée" : "Journée";
  const stamp = element("div");
  stamp.className = "cat-stamp";
  stamp.setAttribute("aria-hidden", "true");
  const days = twoDays && start.getUTCMonth() === end.getUTCMonth()
    ? start.getUTCDate() + " + " + end.getUTCDate() : String(start.getUTCDate());
  stamp.append(element("span", month.format(start)), element("strong", days), element("small", String(start.getUTCFullYear())));

  const summary = element("div");
  summary.className = "cat-session-info";
  const when = twoDays ? weekday.format(start) + " et " + weekday.format(end) : "";
  const details = [when.charAt(0).toUpperCase() + when.slice(1), renewal && twoDays ? "" : rhythm, duration].filter(Boolean).join(" · ");
  const hours = element("p", publicHours(row).replace(/\b0?(\d{1,2}):(\d{2})\b/g, "$1 h $2"));
  hours.className = "cat-hours";
  summary.append(element("p", title), element("h3", dates), element("p", details), hours);
  if (row.web_mode !== "distance") summary.append(element("p", publicLocation(row)));
  const spots = spotsLeft(row);
  const closed = requiresCma(row, now);
  const cutoff = deadline(row);
  const message = closed
    ? "Inscriptions à l’écrit closes. Si la CMA n’a pas déjà validé votre dossier et votre paiement, choisissez une autre session."
    : spots && cutoff ? "Clôture CMA le " + formatSessionPeriod(cutoff) + " à midi." : "";
  if (message) {
    const notice = element("p", message);
    notice.className = "cat-cma";
    summary.append(notice);
  }
  const cost = element("div");
  cost.className = "cat-session-cost";
  cost.append(element("strong", publicPrice(row)));
  if (renewal && twoDays) cost.append(element("span", "pour les deux jours"));
  if (renewal) cost.append(element("small", "Attestation incluse"));
  const action = element("div");
  action.className = "cat-session-action";
  article.dataset.availability = !spots ? "full" : closed ? "registered" : "open";
  const state = !spots ? "Complet" : closed ? "Inscrits à l’écrit uniquement" :
    spots === 1 ? "1 place disponible" : spots + " places disponibles";
  const button = element("button", !spots ? "Demander un rappel" : closed ? "Déjà inscrit à l’écrit" : "Demander une place");
  button.type = "button";
  button.className = "vr-go";
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-label", button.textContent + " · " + title + " · " + dates);
  if (spots) button.dataset.place = row.id;
  else button.dataset.remind = row.id;
  action.append(element("p", state), button);
  action.append(element("small", spots ? "Sans paiement. L’école confirme votre place." : "L’école vous propose d’autres dates."));
  article.append(stamp, summary, cost, action);
  return article;
}

// Les fiches, leurs liens de campagne et leurs tarifs sont déjà dans le HTML.
// Le choix d'une rubrique n'attribue jamais un métier au formulaire.
function bindProjects(page: HTMLElement, search: string, signal: AbortSignal) {
  const menu = page.querySelector<HTMLSelectElement>("#projet-catalogue")!;
  const panels = Array.from(page.querySelectorAll<HTMLElement>(".cat-panel"));
  const links = page.querySelectorAll<HTMLAnchorElement>("[data-project-link]");
  const icons = page.querySelectorAll<HTMLElement>("[data-project-icon]");
  const query = new URLSearchParams(search);
  const requested = query.getAll("objectif").length === 1 ? query.get("objectif") : null;

  function showMode(panel: HTMLElement, online: boolean) {
    const mode = online && panel.querySelector('[data-format="online"]') ? "online" : "room";
    for (const button of panel.querySelectorAll<HTMLElement>("[data-format]"))
      button.setAttribute("aria-pressed", String(button.dataset.format === mode));
    for (const block of panel.querySelectorAll<HTMLElement>("[data-mode]"))
      block.hidden = block.dataset.mode !== mode;
  }
  function showProject(panel: HTMLElement) {
    menu.value = panel.id;
    for (const item of panels) item.hidden = item !== panel;
    for (const icon of icons) icon.hidden = icon.dataset.projectIcon !== panel.id;
    for (const link of links) {
      if (link.dataset.projectLink === panel.id) link.setAttribute("aria-current", "true");
      else link.removeAttribute("aria-current");
    }
  }
  function fromHash() {
    return document.getElementById(location.hash.slice(1))?.closest<HTMLElement>(".cat-panel");
  }
  function remember(panel: HTMLElement) {
    if (!/^\/formations\/?$/.test(location.pathname)) return;
    const online = !!panel.querySelector('[data-format="online"][aria-pressed="true"]');
    try {
      history.replaceState({ ...history.state, catalogueOnline: online }, "", "#" + panel.id);
    } catch { /* L'interface fonctionne également sans historique. */ }
  }
  const start = fromHash() ?? panels.find(p => p.dataset.objective === requested) ?? panels[0];
  showProject(start);
  showMode(start, history.state?.catalogueOnline ??
    (query.get("formule") === "en-ligne" || query.get("rythme") === "en-ligne"));
  menu.addEventListener("change", () => {
    const panel = panels.find(p => p.id === menu.value);
    if (!panel) return;
    showProject(panel);
    remember(panel);
  }, { signal });
  page.addEventListener("click", event => {
    if (event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    const target = event.target instanceof Element && event.target.closest<HTMLElement>("[data-project-link], [data-format]");
    if (!target) return;
    const panel = target.closest<HTMLElement>(".cat-panel") ?? panels.find(p => p.id === target.dataset.projectLink);
    if (!panel) return;
    event.preventDefault();
    if (target.dataset.format) showMode(panel, target.dataset.format === "online");
    else {
      showProject(panel);
      if (panel.getBoundingClientRect().top < 80) panel.scrollIntoView?.({ block: "start" });
      if (!event.detail) panel.focus({ preventScroll: true });
    }
    remember(panel);
  }, { signal });
  window.addEventListener("hashchange", () => {
    const panel = fromHash();
    if (!panel) return;
    showProject(panel);
    if (history.state?.catalogueOnline !== undefined) showMode(panel, history.state.catalogueOnline);
    panel.scrollIntoView?.({ block: "start" });
  }, { signal });
}

// Le HTML est commun aux accès directs et aux navigations internes.
// Les deux listes déroulantes pilotent le même planning, sans requête par filtre.
export function bindCatalogue(search: string) {
  const page = document.querySelector<HTMLElement>(".catalogue main")!;
  const sessions = page.querySelector<HTMLElement>("#sessions")!;
  const pick = page.querySelector<HTMLSelectElement>("#choix-formation")!;
  const filter = page.querySelector<HTMLSelectElement>("#filtre-formation")!;
  const status = sessions.querySelector<HTMLElement>("#etat-dates")!;
  const list = sessions.querySelector<HTMLElement>("[data-dates]")!;
  const more = sessions.querySelector<HTMLButtonElement>("[data-more]")!;
  const clear = sessions.querySelector<HTMLButtonElement>("[data-clear]")!;
  const alternate = sessions.querySelector<HTMLButtonElement>(".cat-alternate")!;
  const offers = page.querySelectorAll<HTMLElement>("[data-offer]");
  const abort = new AbortController();
  const { signal } = abort;
  bindProjects(page, search, signal);
  let rows: PublicSession[] = [];
  let active = false;
  let expanded = false;
  let lastRead = 0;
  let state: "idle" | "loading" | "ready" | "error" = "idle";
  let busy = false;
  let previous = "";

  // Une police ou le planning au-dessus de la FAQ peut déplacer la cible
  // initiale. Ne plus corriger la position dès que le visiteur agit.
  const hash = location.hash;
  const target = document.getElementById(hash.slice(1));
  let align = !!target && page.contains(target);
  const release = () => { align = false; };
  if (align) {
    for (const type of ["pointerdown", "wheel", "keydown", "touchstart", "hashchange"])
      window.addEventListener(type, release, { passive: true, signal, once: true });
  }
  function alignTarget() {
    if (align) requestAnimationFrame(() => {
      if (align && !signal.aborted && hash === location.hash) target?.scrollIntoView?.({ behavior: "instant" });
    });
  }
  if (align) void Promise.resolve(document.fonts?.ready).then(alignTarget);

  function render() {
    const now = new Date();
    const result = catalogueDates(rows, filter.value, now);
    const dates = result.rows;
    const count = dates.length;
    const signature = JSON.stringify([state, filter.value, expanded, result.uncertain,
      dates.map(row => [row, requiresCma(row, now)])]);
    if (signature === previous) return;
    previous = signature;
    const pending = state === "loading" || state === "idle";
    status.textContent = pending ? "Chargement des sessions…" : state === "error" ? "Le calendrier est indisponible." :
      count ? (count === 1 ? "1 session" : count + " sessions") + (expanded || count <= 6 ? "" : " · 6 affichées") :
      result.uncertain ? "Les dates sont à vérifier auprès de l’école." : "Aucune date à venir pour ce choix.";
    const output = document.createDocumentFragment();
    if (result.uncertain && count) output.append(element("p", "Certaines dates sont à confirmer auprès de l’école."));
    if (!pending && !count) {
      const button = element("button", state === "error" ? "Réessayer" : "Demander un rappel");
      button.type = "button";
      button.className = "vr-go";
      if (state === "error") button.dataset.retry = "";
      else {
        button.dataset.remind = "";
        button.setAttribute("aria-haspopup", "dialog");
      }
      output.append(button);
    }
    for (const row of dates.slice(0, expanded ? count : 6)) output.append(dateRow(row, now));
    const focused = list.contains(document.activeElement) ? document.activeElement?.closest<HTMLElement>("[data-session]")?.dataset.session : "";
    list.replaceChildren(output);
    if (!pending && (hash === "#acces" || hash === "#questions")) alignTarget();
    more.hidden = count <= 6;
    alternate.hidden = !filter.value || !dates.some(row => spotsLeft(row) > 0);
    more.textContent = expanded ? "Afficher moins de dates" : "Afficher toutes les dates (" + count + ")";
    more.setAttribute("aria-expanded", String(expanded));
    if (focused) {
      const target = Array.from(list.querySelectorAll<HTMLElement>("[data-session]")).find(el => el.dataset.session === focused);
      (target?.querySelector("button") ?? sessions).focus({ preventScroll: true });
    }
  }

  let reading = false;
  async function read() {
    if (reading || signal.aborted) return;
    reading = true;
    if (state !== "ready") {
      state = "loading";
      render();
    }
    try {
      const incoming = await fetchPublicSessions({ catalogue: true });
      if (signal.aborted) return;
      rows = incoming;
      state = "ready";
      render();
    } catch {
      if (signal.aborted) return;
      rows = [];
      state = "error";
      render();
    } finally {
      reading = false;
      lastRead = Date.now();
    }
  }
  function resume() {
    if (active && document.visibilityState !== "hidden" && Date.now() - lastRead >= 30_000) void read();
  }
  function remember() {
    // Conserver uniquement l’identifiant public de l’offre, jamais les champs du dossier.
    if (!/^\/formations\/?$/.test(location.pathname)) return;
    try { history.replaceState({ ...history.state, catalogueFilter: filter.value }, ""); }
    catch { /* La sélection reste utilisable sans historique. */ }
  }
  function select(id: string) {
    pick.value = id;
    filter.value = pick.selectedIndex < 0 ? "" : id;
    pick.value = filter.value;
    clear.hidden = !filter.value;
    for (const offer of offers) {
      if (offer.dataset.offer === filter.value) offer.setAttribute("aria-current", "true");
      else offer.removeAttribute("aria-current");
    }
    expanded = false;
    render();
  }
  select(history.state?.catalogueFilter ?? selectedOfferId(search));
  for (const input of [filter, pick]) input.addEventListener("change", () => {
    select(input.value);
    remember();
    if (input === filter && state === "idle") void read();
  }, { signal });
  clear.addEventListener("click", () => {
    select("");
    remember();
    filter.focus({ preventScroll: true });
    if (state === "idle") void read();
  }, { signal });
  more.addEventListener("click", () => {
    expanded = !expanded;
    render();
    if (!expanded) sessions.scrollIntoView();
    else list.querySelectorAll<HTMLButtonElement>("article button")[6]?.focus();
  }, { signal });

  async function open(action: CatalogueAction, trigger: HTMLElement) {
    if (busy) return;
    busy = true;
    const hint = element("p", "Ouverture du formulaire…");
    hint.className = "vr-network";
    hint.role = "status";
    page.append(hint);
    try {
      const { showCatalogueDialog } = await import("./dialog");
      if (signal.aborted) return;
      showCatalogueDialog(action, trigger, () => { busy = false; resume(); });
    } catch {
      busy = false;
      const notice = element("p", "Ouverture impossible. Réessayez ou appelez le 01 88 75 05 55.");
      notice.className = "vr-network";
      notice.role = "alert";
      page.append(notice);
      window.setTimeout(() => notice.remove(), 6000);
    } finally { hint.remove(); }
  }

  page.addEventListener("click", event => {
    const target = event.target instanceof Element && event.target.closest<HTMLElement>("button, a");
    if (!target || event.defaultPrevented || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    const { calendar, register, pay, place, remind, retry } = target.dataset;
    if (calendar) {
      select(calendar);
      remember();
    }
    if (retry !== undefined) {
      sessions.focus({ preventScroll: true });
      void read();
    }
    if (register || pay) {
      event.preventDefault();
      void open({ type: pay ? "payment" : "register", id: (register ?? pay)! }, target);
    }
    if (place || remind !== undefined) {
      event.preventDefault();
      const row = catalogueDates(rows, filter.value).rows.find(r => r.id === (place ?? remind));
      if ((place && (!row || spotsLeft(row) === 0)) || (remind && !row)) { render(); return; }
      if (place && row) void open({ type: "place", row }, target);
      else void open({ type: "callback", id: filter.value, row }, target);
    }
  }, { signal });

  // La barre fixe ne doit pas répéter l’action déjà visible dans le sélecteur.
  const dock = document.querySelector<HTMLElement>(".vr-dock");
  const button = page.querySelector<HTMLElement>(".cat-search .vr-go");
  const dockObserver = typeof IntersectionObserver === "undefined" ? undefined : new IntersectionObserver(([entry]) => {
    dock?.classList.toggle("vr-inview", entry.intersectionRatio >= 0.99);
  }, { rootMargin: "-78px 0px -70px", threshold: [0, 0.99, 1] });
  if (button) dockObserver?.observe(button);

  const observer = typeof IntersectionObserver === "undefined" ? undefined : new IntersectionObserver(([entry]) => {
    active = entry.isIntersecting;
    if (active) resume();
  }, { rootMargin: "380px 0px" });
  observer?.observe(sessions);
  const arrival = () => {
    if (location.hash === "#sessions" || !observer) {
      active = true;
      resume();
    }
  };
  arrival();
  window.addEventListener("hashchange", () => {
    // Un lien d’ancre natif crée une nouvelle entrée, initialement sans état.
    if (history.state?.catalogueFilter === undefined) remember();
    arrival();
  }, { signal });
  window.addEventListener("online", () => { if (active) void read(); }, { signal });
  window.addEventListener("focus", resume, { signal });
  window.addEventListener("pageshow", resume, { signal });
  document.addEventListener("visibilitychange", resume, { signal });
  const timer = window.setInterval(() => {
    if (!active || document.visibilityState === "hidden") return;
    if (Date.now() - lastRead >= 120_000) void read();
    else if (state === "ready") render();
  }, 15_000);
  return () => { abort.abort(); observer?.disconnect(); dockObserver?.disconnect(); clearInterval(timer); };
}
