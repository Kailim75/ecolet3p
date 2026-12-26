import "./siteBootstrap";
import "./course/renewalStart.css";
import "./components/layout/HomeFooter.css";
import "./components/preview52/fonts.css";
import "./components/formations/Renewal.css";
import "./components/formations/InitialFormation.css";
import "./components/school/School.css";
import { loadFilmPoster, playClassFilm } from "./components/school/playClassFilm";
import { installGallery } from "./components/school/gallery";
import { lightPage } from "./course/lightPage";
import { syncAnalyticsConsent } from "./lib/analytics";

function start() {
  const { root, dock, updateDock, notice } = lightPage();
  const visit = dock.querySelector<HTMLElement>(".vr-go")!;
  visit.dataset.visit = "";
  visit.setAttribute("aria-haspopup", "dialog");
  updateDock(document.querySelector<HTMLElement>("#visite [data-visit]") ?? undefined);
  installGallery();
  const film = root.querySelector<HTMLAnchorElement>(".class-film a");
  if (film) {
    loadFilmPoster(film);
    film.addEventListener("click", event => playClassFilm(event, film));
  }
  let busy = false;
  root.addEventListener("click", async event => {
    const target = event.target instanceof Element && event.target.closest<HTMLElement>('[aria-haspopup="dialog"]');
    if (!target || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (busy) return;
    const trigger = target.closest("#menu-mobile") ? document.querySelector<HTMLElement>('[aria-controls="menu-mobile"]')! : target;
    busy = true;
    const loading = notice("Ouverture du formulaire…", true);
    try {
      const { showSchoolDialog } = await import("./course/CourseDialog");
      showSchoolDialog(target.hasAttribute("data-visit"), trigger, () => { busy = false; });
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
}

start();
