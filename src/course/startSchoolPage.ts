import { activeProject, courseHome } from "../components/formations/courseLinks";
import { lightPage } from "./lightPage";
import { syncAnalyticsConsent } from "../lib/analytics";

export function startSchoolPage(path: string) {
  const search = location.search;
  const project = activeProject(path, search);
  const { root, dock, notice } = lightPage(project);
  if (project) {
    for (const link of root.querySelectorAll<HTMLAnchorElement>('a[aria-haspopup="dialog"][href$="#rappel"]')) {
      link.href = courseHome(search, project) + "#rappel";
    }
  }

  let busy = false;
  root.addEventListener("click", async event => {
    const target = event.target instanceof Element && event.target.closest<HTMLElement>('[aria-haspopup="dialog"]');
    if (event.defaultPrevented || !target || target.closest(".public-site") && !target.closest(".vr-contacts") || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (busy) return;
    const trigger = target.closest("#menu-mobile") ? document.querySelector<HTMLElement>('[aria-controls="menu-mobile"]')! : target;
    busy = true;
    const loading = notice("Ouverture du formulaire…", true);
    try {
      const { showSchoolDialog } = await import("./CourseDialog");
      showSchoolDialog(target.hasAttribute("data-visit"), trigger, () => { busy = false; }, project);
    } catch {
      busy = false;
      notice("Ouverture impossible. Réessayez ou appelez le 01 88 75 05 55.");
    } finally {
      loading.remove();
    }
  });
  window.addEventListener("pageshow", event => {
    if (event.persisted && syncAnalyticsConsent()) window.location.reload();
  });
  return { root, dock, search };
}
