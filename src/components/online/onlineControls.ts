import { urlChoice, withCampaign } from "../formations/courseLinks";

export function practiceQuote(search: string, value: string) {
  const job = value === "taxi" || value === "vtc" || value === "vmdtr" ? value : "";
  return withCampaign("/contact?projet=pratique-en-ligne" + (job ? "&metier=" + job : "") + "#formulaire", search);
}

// Même exemple et même devis en accès direct et en navigation interne.
// L’exercice est local. Aucune réponse n’est envoyée ou mise en stockage.
export function bindOnline(search: string, onTrialVisible: (visible: boolean) => void) {
  const sample = document.querySelector<HTMLElement>("#exemple")!;
  const feedback = sample.querySelector<HTMLElement>("#correction")!;
  const field = document.querySelector<HTMLSelectElement>("#devis #metier")!;
  const quote = document.querySelector<HTMLAnchorElement>("#devis [data-quote]")!;
  const trial = document.querySelector<HTMLElement>("#essai .vr-go")!;

  function correct() {
    const value = sample.querySelector<HTMLInputElement>("input:checked")?.value;
    feedback.textContent = value
      ? (value === "33" ? "Bonne réponse ! " : "Il reste 33 €. ") + "45 € − 12 € = 33 €."
      : "Choisissez une réponse pour voir le calcul.";
    if (value) sample.dataset.answer = value === "33" ? "correct" : "incorrect";
    else delete sample.dataset.answer;
  }
  function updateQuote() {
    quote.setAttribute("href", practiceQuote(search, field.value));
  }
  // Le choix ne concerne que le devis, y compris au retour de Contact.
  // Garder uniquement le code métier dans l’entrée d’historique actuelle.
  function choose() {
    updateQuote();
    if (!/^\/preparation-examen-en-ligne\/?$/.test(location.pathname)) return;
    try {
      history.replaceState({ ...history.state, practiceJob: field.value }, "");
    } catch { /* Le lien de devis reste fonctionnel si l’historique est indisponible. */ }
  }
  function restore() {
    const saved = history.state?.practiceJob;
    if (saved === "" || saved === "taxi" || saved === "vtc" || saved === "vmdtr") field.value = saved;
    correct();
    updateQuote();
  }
  field.value = urlChoice(search).job ?? "";
  restore();
  sample.addEventListener("change", correct);
  field.addEventListener("change", choose);
  window.addEventListener("pageshow", restore);
  let observer: IntersectionObserver | undefined;
  if (typeof IntersectionObserver !== "undefined") {
    observer = new IntersectionObserver(([entry]) => onTrialVisible(entry.intersectionRatio >= 0.99),
      { rootMargin: "-78px 0px -70px", threshold: [0, 0.99, 1] });
    observer.observe(trial);
  }
  return () => {
    observer?.disconnect();
    sample.removeEventListener("change", correct);
    field.removeEventListener("change", choose);
    window.removeEventListener("pageshow", restore);
  };
}
