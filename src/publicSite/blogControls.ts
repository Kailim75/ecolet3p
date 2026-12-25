import { isSitePreview } from "@/lib/sitePreview";
import { isValidEmail } from "@/lib/formValidation";

function bindSignup(form: HTMLFormElement, signal: AbortSignal) {
  const button = form.querySelector("button")!;
  const input = form.querySelector("input")!;
  const status = form.querySelector('[role="status"]')!;
  const source = form.dataset.subscription!;
  const guide = source.startsWith("blog-lead-magnet-");
  let sending = false;
  button.disabled = false;
  form.addEventListener("submit", async event => {
    event.preventDefault();
    if (sending) return;
    const email = input.value.trim();
    if (!isValidEmail(email) || email.length > 255 || input.validity.typeMismatch) {
      status.textContent = "Saisissez une adresse e-mail valide.";
      input.setAttribute("aria-invalid", "true");
      input.focus();
      return;
    }
    input.removeAttribute("aria-invalid");
    if (isSitePreview()) {
      status.textContent = guide ? "Demande simulée. Aucune inscription et aucun guide envoyé." :
        "Inscription simulée. Aucune adresse enregistrée et aucun e-mail envoyé.";
      form.reset();
      return;
    }
    sending = true;
    button.disabled = true;
    input.readOnly = true;
    form.setAttribute("aria-busy", "true");
    status.textContent = "Enregistrement en cours…";
    let saved = false;
    try {
      // Le guide et la newsletter ne sont pas des demandes commerciales.
      const { supabase } = await import("@/integrations/supabase/client");
      if (signal.aborted) return;
      const { error } = await supabase.from("newsletter_subscribers").insert({ email, source });
      if (error?.code === "23505" && !guide) {
        status.textContent = "Cette adresse est déjà inscrite. Vérifiez vos e-mails ou contactez l’école.";
        return;
      }
      // Un abonné peut redemander le guide. Le service vérifie que son abonnement reste actif.
      if (error && error.code !== "23505") throw error;
      saved = true;
      const endpoint = guide ? "send-lead-magnet-guide" : "send-newsletter-confirmation";
      const result = await supabase.functions.invoke(endpoint, { body: { email, source } });
      if (result.error || result.data?.success === false ||
          (guide && (result.data?.success !== true || result.data?.sent !== true))) throw new Error("Envoi refusé");
      status.textContent = guide ? "Guide envoyé. Vérifiez votre boîte mail." : "Merci pour votre inscription à la newsletter.";
      form.reset();
    } catch {
      status.textContent = !saved ? "Inscription impossible. Réessayez ou appelez le 01 88 75 05 55." :
        guide ? "Le guide n’a pas pu être envoyé. Lisez-le sans inscription ci-dessus ou réessayez dans une minute." :
        "Inscription enregistrée. L’e-mail de confirmation n’a pas pu être envoyé.";
    } finally {
      sending = false;
      button.disabled = false;
      input.readOnly = false;
      form.removeAttribute("aria-busy");
    }
  }, { signal });
}

export function bindBlog(root: HTMLElement): () => void {
  const controller = new AbortController();
  const { signal } = controller;
  root.querySelectorAll<HTMLFormElement>("form[data-subscription]").forEach(form => bindSignup(form, signal));
  const select = root.querySelector<HTMLSelectElement>("#pb-category");
  if (select) {
    const filter = select.closest<HTMLElement>(".pb-filter")!;
    const items = root.querySelectorAll<HTMLElement>("[data-topic]");
    const update = () => {
      let count = 0;
      items.forEach(item => {
        item.hidden = !!select.value && item.dataset.topic !== select.value;
        if (!item.hidden) count++;
      });
      filter.querySelector('[role="status"]')!.textContent = count + (count === 1 ? " article" : " articles");
    };
    select.addEventListener("change", update, { signal });
    filter.hidden = false;
    update();
  }
  const share = root.querySelector<HTMLButtonElement>("[data-share]");
  if (share) {
    share.hidden = false;
    const message = share.nextElementSibling!;
    const url = share.dataset.share!;
    share.addEventListener("click", async () => {
      message.textContent = "";
      try {
        if (navigator.share) await navigator.share({ title: document.title, url });
        else {
          await navigator.clipboard.writeText(url);
          message.textContent = "Lien copié.";
        }
      } catch (error) {
        if (!(error instanceof Error && error.name === "AbortError")) message.textContent = "Lien à copier : " + url;
      }
    }, { signal });
  }
  const progress = root.querySelector<HTMLElement>(".pb-progress");
  const article = root.querySelector(".pb-reading article");
  if (progress && article) {
    const update = () => {
      const bounds = article.getBoundingClientRect();
      progress.style.transform = "scaleX(" + Math.min(1, Math.max(0, (window.innerHeight - bounds.top) / Math.max(1, bounds.height))) + ")";
    };
    window.addEventListener("scroll", update, { passive: true, signal });
    window.addEventListener("resize", update, { signal });
    update();
  }
  return () => controller.abort();
}
