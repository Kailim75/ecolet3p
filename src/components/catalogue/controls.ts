import { catalogueDates, selectedOfferId } from "./dates";
import { requiresCma } from "../formations/catalogueOffer";
import { courseLabel } from "../formations/courseLinks";
import { deadline } from "../preview52/schedule";
import { formatSessionPeriod } from "@/lib/formatSessionPeriod";
import {
  categoryLabel, fetchPublicSessions, publicHours, publicLocation, publicPrice,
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

function dateRow(row: PublicSession, now: Date) {
  const article = element("article");
  article.dataset.session = row.id;
  const summary = element("div");
  const period = formatSessionPeriod(row.start_date, row.end_date).replace(/^du /, "Du ");
  summary.append(element("p", categoryLabel(row.formations.category)), element("h3", courseLabel(publicTitle(row))));
  const details = element("div");
  details.append(element("strong", period), element("p", publicHours(row)), element("p", publicLocation(row)));
  const spots = spotsLeft(row);
  const closed = requiresCma(row, now);
  const end = deadline(row);
  if (closed) details.append(element("p", "Écrit clos. Votre dossier et votre paiement doivent déjà être validés par la CMA."));
  else if (spots && end) details.append(element("p", "Clôture CMA le " + formatSessionPeriod(end) + " à midi."));
  const action = element("div");
  const state = !spots ? "Complet" : closed ? "Inscrits à l’écrit uniquement" :
    spots === 1 ? "1 place disponible" : spots + " places disponibles";
  const button = element("button", !spots ? "Demander un rappel" : closed ? "Déjà inscrit à l’écrit" : "Demander une place");
  button.type = "button";
  button.className = "vr-go";
  button.setAttribute("aria-haspopup", "dialog");
  button.setAttribute("aria-label", button.textContent + " · " + courseLabel(publicTitle(row)) + " · " + period);
  if (spots) button.dataset.place = row.id;
  else button.dataset.remind = row.id;
  action.append(element("strong", publicPrice(row)), element("p", state), button);
  article.append(summary, details, action);
  return article;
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
  const abort = new AbortController();
  const { signal } = abort;
  let rows: PublicSession[] = [];
  let active = false;
  let expanded = false;
  let lastRead = 0;
  let state: "idle" | "loading" | "ready" | "error" = "idle";
  let busy = false;
  let previous = "";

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
    more.hidden = count <= 6;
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
    expanded = false;
    render();
  }
  select(history.state?.catalogueFilter ?? selectedOfferId(search));
  for (const input of [filter, pick]) input.addEventListener("change", () => {
    select(input.value);
    remember();
    if (input === filter && state === "idle") void read();
  }, { signal });
  more.addEventListener("click", () => {
    expanded = !expanded;
    render();
    if (!expanded) sessions.scrollIntoView();
    else list.querySelectorAll("article button")[6]?.closest("article")?.querySelector("button")?.focus();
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
  window.addEventListener("hashchange", arrival, { signal });
  window.addEventListener("online", read, { signal });
  window.addEventListener("focus", resume, { signal });
  window.addEventListener("pageshow", resume, { signal });
  document.addEventListener("visibilitychange", resume, { signal });
  const timer = window.setInterval(() => {
    if (!active || document.visibilityState === "hidden") return;
    if (Date.now() - lastRead >= 120_000) void read();
    else if (state === "ready") render();
  }, 15_000);
  return () => { abort.abort(); observer?.disconnect(); clearInterval(timer); };
}
