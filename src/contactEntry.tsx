import "./siteBootstrap";
import "./course/renewalStart.css";
import "./components/layout/HomeFooter.css";
import "./components/preview52/fonts.css";
import "./components/formations/Renewal.css";
import "./components/formations/InitialFormation.css";
import "./components/contact/Contact.css";
import { hydrateRoot } from "react-dom/client";
import ContactForm from "./components/contact/ContactForm";
import { activeProject, courseHome } from "./components/formations/courseLinks";
import { lightPage } from "./course/lightPage";
import { syncAnalyticsConsent } from "./lib/analytics";

function start() {
  const search = location.search;
  const project = activeProject("/contact", search);
  const { root, dock, notice } = lightPage(project);
  if (project) {
    for (const link of root.querySelectorAll<HTMLAnchorElement>('a[aria-haspopup="dialog"][href$="#rappel"]')) {
      link.href = courseHome(search, project) + "#rappel";
    }
  }

  // Seul le formulaire est hydraté. La base et ses dépendances ne sont
  // chargées qu'au premier envoi valide, jamais dans l’aperçu.
  const region = document.getElementById("formulaire")!;
  hydrateRoot(region, <ContactForm search={search} prerender save={async (...args) => {
    const { saveContact } = await import("./components/contact/saveContact");
    return saveContact(...args);
  }} />);
  if ("IntersectionObserver" in window) {
    const observer = new IntersectionObserver(([entry]) => dock.classList.toggle("vr-inview", entry.isIntersecting),
      { rootMargin: "-100px 0px -160px" });
    observer.observe(region);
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
}

start();
