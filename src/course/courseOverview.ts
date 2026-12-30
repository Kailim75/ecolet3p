// Les deux rendus (React ou HTML prérendu) partagent le même sélecteur natif.
// Le résumé reflète le planning affiché, sans nouvelle requête ni calcul de places.
export function bindCourseOverview(search = location.search) {
  const page = document.querySelector<HTMLElement>(".co-page");
  const sessions = page?.querySelector("#sessions");
  const preview = page?.querySelector<HTMLElement>("[data-course-date]");
  const cta = page?.querySelector<HTMLElement>("[data-course-action]");
  if (!sessions || !preview || !cta) return;
  const online = page.querySelector<HTMLInputElement>('input[name="formule"][value="en-ligne"]');
  if (online && (new URLSearchParams(search).get("formule") === "en-ligne" || location.hash === "#en-ligne"))
    online.checked = true;

  const update = () => {
    const rows = sessions.querySelectorAll(".vr-book .vr-date");
    const next = sessions.querySelector(".vr-available")?.closest("article");
    const date = next?.querySelector("h2")?.textContent;
    const time = next?.querySelector(".vr-time p")?.textContent;
    preview.hidden = !(date && time);
    preview.querySelector("b")!.textContent = date || "";
    preview.querySelector("small")!.textContent = time || "";
    cta.textContent = next ? rows.length > 1 ? `Voir les ${rows.length} dates` : "Choisir ma date"
      : rows.length ? "Voir les conditions" : "Voir les dates";
  };
  update();
  const observer = new MutationObserver(update);
  observer.observe(sessions, { childList: true, subtree: true, characterData: true });
  return () => observer.disconnect();
}
