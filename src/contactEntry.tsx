import "./siteBootstrap";
import "./course/renewalStart.css";
import "./components/layout/HomeFooter.css";
import "./components/preview52/fonts.css";
import "./components/formations/Renewal.css";
import "./components/formations/InitialFormation.css";
import "./components/contact/Contact.css";
import { hydrateRoot } from "react-dom/client";
import { bindContactPage } from "./components/contact/contactPage";
import ContactForm from "./components/contact/ContactForm";
import { startSchoolPage } from "./course/startSchoolPage";

function start() {
  const { dock, search } = startSchoolPage("/contact");
  // Seul le formulaire est hydraté. La base et ses dépendances ne sont
  // chargées qu'au premier envoi valide, jamais dans l’aperçu.
  const region = document.getElementById("formulaire")!;
  hydrateRoot(region, <ContactForm search={search} prerender save={async (...args) => {
    const { saveContact } = await import("./components/contact/saveContact");
    return saveContact(...args);
  }} />);
  bindContactPage(visible => dock.classList.toggle("vr-inview", visible));
}

start();
