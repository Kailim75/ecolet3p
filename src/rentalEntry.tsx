import "./siteBootstrap";
import "./course/renewalStart.css";
import "./components/layout/HomeFooter.css";
import "./components/preview52/fonts.css";
import "./components/formations/Renewal.css";
import "./components/formations/InitialFormation.css";
import "./components/formations/Rental.css";
import { activeProject, legacyRentalLink } from "./components/formations/courseLinks";
import { lightPage } from "./course/lightPage";
import { syncAnalyticsConsent } from "./lib/analytics";

// En accès direct, le véhicule et les prix sont déjà dans le HTML. Aucun
// planning à consulter, le candidat apporte sa propre date d’examen.
function start() {
  const legacy = legacyRentalLink(location.pathname, location.search, location.hash);
  if (legacy) return location.replace(legacy);
  const project = activeProject(location.pathname, "");
  const { root, updateDock, notice } = lightPage(project);
  updateDock(document.querySelector<HTMLElement>(project ? "#sessions [data-rental]" : "#vehicules") ?? undefined);
  let busy = false;
  root.addEventListener("click", async event => {
    const target = event.target instanceof Element && event.target.closest<HTMLElement>('[aria-haspopup="dialog"]');
    if (!target || event.button || event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
    event.preventDefault();
    if (busy) return;
    const job = target.dataset.rental;
    const trigger = target.closest("#menu-mobile") ? document.querySelector<HTMLElement>('[aria-controls="menu-mobile"]')! : target;
    busy = true;
    const loading = notice("Ouverture du formulaire…", true);
    try {
      const { showRentalDialog } = await import("./course/CourseDialog");
      if (job === "vtc" || job === "taxi" || job === "vmdtr") {
        showRentalDialog({ job, kind: "rental" }, false, trigger, () => { busy = false; });
      } else {
        showRentalDialog(project, true, trigger, () => { busy = false; });
      }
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
