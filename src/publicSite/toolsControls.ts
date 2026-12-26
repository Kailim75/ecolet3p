import { parisTime } from "@/lib/parisTime";
import { isSitePreview } from "@/lib/sitePreview";
import { pratiqueParSession } from "@/data/cma2027";

function calendar(page: HTMLElement, signal: AbortSignal) {
  const session = page.querySelector<HTMLSelectElement>("#session-ecrit")!;
  const department = page.querySelector<HTMLSelectElement>("#departement-examen")!;
  const result = page.querySelector<HTMLElement>("#periode-conduite")!;
  const rows = page.querySelectorAll<HTMLElement>("[data-written]");
  const formatter = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Europe/Paris" });
  const date = (value: string) => formatter.format(new Date(value + "T12:00:00Z"));
  const text = (selector: string, value: string) => {
    const target = page.querySelector<HTMLElement>(selector)!;
    if (target.textContent !== value) target.textContent = value;
  };
  function update() {
    const now = parisTime(new Date());
    const closed = (cutoff: string) => now >= cutoff + " 12:00";
    let next = false;
    for (const row of rows) {
      const { written, cutoff } = row.dataset;
      const past = closed(cutoff!);
      const nearest = !past && !next;
      row.toggleAttribute("data-next", nearest);
      row.toggleAttribute("data-closed", past);
      row.querySelector("[data-deadline]")!.textContent =
        past ? "Inscriptions closes depuis le" : nearest ? "Prochaine clôture le" : "Clôture le";
      if (nearest) {
        next = true;
        text("[data-next-label]", "Prochaine clôture de l’écrit");
        text("[data-next-date]", date(cutoff!) + " à 12 h");
        text("[data-next-written]", "Écrit CMA à partir du " + date(written!));
      }
    }
    if (!next) {
      text("[data-next-label]", "Calendrier 2027");
      text("[data-next-date]", "Inscriptions closes");
      text("[data-next-written]", "Consultez la CMA pour les prochaines échéances.");
    }
    const period = pratiqueParSession[session.value]?.[department.value];
    const message = period
      ? "Période prévisionnelle de conduite du " + period[0] + ". " +
          (closed(period[1]) ? "Inscriptions closes depuis le " : "Clôture des inscriptions à la pratique le ") +
          date(period[1]) + " à 12 h."
      : "Choisissez une session et un département pour afficher les dates de conduite.";
    if (result.textContent !== message) result.textContent = message;
  }
  let timer: number;
  function refresh() {
    window.clearTimeout(timer);
    update();
    timer = window.setTimeout(refresh, 60_000 - Date.now() % 60_000);
  }
  session.addEventListener("change", update, {signal});
  department.addEventListener("change", update, {signal});
  document.addEventListener("visibilitychange", refresh, {signal});
  window.addEventListener("pageshow", refresh, {signal});
  signal.addEventListener("abort", () => window.clearTimeout(timer), {once:true});
  refresh();
}

function payment(page: HTMLElement, query: URLSearchParams, signal: AbortSignal) {
  const status = query.get("payment");
  const block = page.querySelector<HTMLElement>("[data-payment-return]")!;
  const label = page.querySelector<HTMLElement>("[data-payment-label]")!;
  // Le retour navigateur ne suffit jamais à constater un règlement.
  const title = status === "return" ? "Retour depuis Alma" :
    status === "refused" ? "Demande non acceptée" :
    status === "cancelled" ? "Paiement interrompu" : "";
  label.textContent = title;
  block.hidden = !title;
  const button = page.querySelector<HTMLButtonElement>("[data-alma-open]");
  const input = page.querySelector<HTMLInputElement>("[data-alma-code]");
  const message = page.querySelector<HTMLElement>("[data-alma-status]");
  const uncertain = "Aucun règlement confirmé ici. Avant de réessayer, contactez l’école au 01 88 75 05 55.";
  let generation = 0;
  if (input && button && message) {
    input.addEventListener("keydown", event => {
      if (event.key !== "Enter" || event.isComposing || event.repeat) return;
      event.preventDefault();
      button.click();
    }, { signal });
    // Un retour arrière peut restaurer la page telle qu'elle était juste
    // avant la redirection. Ne jamais renvoyer le code, même depuis le cache.
    window.addEventListener("pagehide", () => {
      generation++;
      input.value = "";
    }, { signal });
    window.addEventListener("pageshow", event => {
      if (!event.persisted) return;
      input.value = "";
      if (button.disabled) {
        message.textContent = uncertain;
        button.disabled = false;
      }
    }, { signal });
  }
  if (input && button && message) button.addEventListener("click", async () => {
    if (button.disabled) return;
    if (isSitePreview()) {
      input.value = "";
      message.textContent = "Essai privé. Aucun accès aux dossiers ni à Alma.";
      return;
    }
    const code = input.value.trim().toLowerCase();
    if (!/^[a-f0-9]{64}$/.test(code)) {
      message.textContent = "Copiez le code complet communiqué par l’école.";
      return;
    }
    input.value = "";
    button.disabled = true;
    const request = ++generation;
    message.textContent = "Vérification de votre dossier…";
    try {
      const [{ supabase }, { pendingCheckoutURL }] = await Promise.all([
        import("@/integrations/supabase/client"), import("@/lib/almaValidation"),
      ]);
      if (signal.aborted || request !== generation) return;
      const { data, error } = await supabase.functions.invoke("create-alma-payment", {
        body: { authorization_code: code },
      });
      if (signal.aborted || request !== generation) return;
      const url = !error && pendingCheckoutURL(data);
      if (!url) throw new Error();
      window.location.assign(url);
    } catch {
      if (signal.aborted || request !== generation) return;
      message.textContent = uncertain;
      button.disabled = false;
    }
  }, { signal });
  page.querySelector<HTMLElement>("[data-payment-example]")!.hidden = !!title;
}

async function unsubscribe(page: HTMLElement, query: URLSearchParams, signal: AbortSignal) {
  const show = (title: string, message: string) => {
    if (signal.aborted) return;
    page.querySelector<HTMLElement>("[data-unsubscribe-title]")!.textContent = title;
    page.querySelector<HTMLElement>("[data-unsubscribe-message]")!.textContent = message;
  };
  const token = query.get("token");
  if (query.getAll("token").length !== 1 || !token || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(token)) {
    show("Lien de désinscription invalide", "Ouvrez le lien complet reçu dans votre e-mail.");
    return;
  }
  if (isSitePreview()) {
    show("Désinscription simulée", "Aperçu uniquement. Votre abonnement reste inchangé.");
    return;
  }
  show("Vérification en cours…", "Traitement de votre demande de désinscription.");
  try {
    const {supabase} = await import("@/integrations/supabase/client");
    if (signal.aborted) return;
    const { data, error } = await supabase.functions.invoke("unsubscribe-newsletter", { body: {token} });
    if (error || data?.success !== true) throw new Error();
    const already = typeof data.message === "string" && data.message.includes("déjà");
    show(already ? "Déjà désinscrit(e)" : "Désinscription réussie",
      "Vous ne recevrez plus la lettre d’information. Vous pouvez vous réinscrire depuis le blog.");
  } catch {
    show("Désinscription non confirmée", "Réessayez depuis votre e-mail ou contactez l’école.");
  }
}

function interactive(page: HTMLElement, tool: string, signal: AbortSignal) {
  const trigger = page.querySelector<HTMLButtonElement>("[data-tool-start]")!;
  const host = page.querySelector<HTMLElement>("#outil")!;
  const notice = page.querySelector<HTMLElement>("[data-tool-message]")!;
  let started = false;
  function locate() {
    const anchor = window.location.hash.slice(1);
    const target = document.getElementById(anchor);
    const current = target && host.contains(target) ? target : host;
    if (!current.hasAttribute("tabindex")) current.tabIndex = -1;
    current.focus({preventScroll:true});
    current.scrollIntoView({block:"start",behavior:"instant"});
  }
  async function open() {
    if (started) {
      if (!host.hidden) locate();
      return;
    }
    started = true;
    trigger.disabled = true;
    notice.hidden = false;
    notice.textContent = "Ouverture en cours…";
    try {
      const { mountTool } = await import("./ToolsMount");
      if (signal.aborted) return;
      await mountTool(host, tool, signal);
      if (signal.aborted) return;
      // Retirer la boîte du flux avant le calcul de l’ancre, y compris si
      // le navigateur diffère les styles :empty pendant la première image.
      notice.hidden = true;
      notice.textContent = "";
      host.hidden = false;
      trigger.disabled = false;
      requestAnimationFrame(() => { if (!signal.aborted) locate(); });
    } catch {
      if (signal.aborted) return;
      started = false;
      trigger.disabled = false;
      notice.textContent = "Ouverture impossible. Vérifiez votre connexion, puis réessayez.";
    }
  }
  trigger.addEventListener("click", open, {signal});
  function follow() {
    if (location.hash === "#outil" || (tool === "card" && /^#(documents|connexion|deposer)$/.test(location.hash))
      || (tool === "profit" && location.hash === "#audit-rentabilite")) void open();
  }
  // Le dock mobile est un frère du main et peut déjà pointer sur l’ancre active.
  document.addEventListener("click", event => {
    if (event.defaultPrevented || event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    if (event.target instanceof Element && event.target.closest('a[href="#outil"]')) void open();
  }, {signal});
  follow();
  window.addEventListener("hashchange", follow, {signal});
}

export function bindTools(root: HTMLElement): () => void {
  const page = root.matches("[data-ps-tool]") ? root : root.querySelector<HTMLElement>("[data-ps-tool]");
  const tool = page?.dataset.psTool;
  if (!page || !tool) return () => {};
  const controller = new AbortController();
  const {signal} = controller;
  const query = new URLSearchParams(location.search);
  if (tool === "calendar") calendar(page, signal);
  else if (tool === "payment") payment(page, query, signal);
  else if (tool === "unsubscribe") void unsubscribe(page, query, signal);
  else interactive(page, tool, signal);
  return () => controller.abort();
}
