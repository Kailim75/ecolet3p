import "./siteBootstrap";
import "./course/renewalStart.css";
import "./components/layout/HomeFooter.css";
import "./components/preview52/fonts.css";
import "./components/formations/Renewal.css";
import "./components/formations/InitialFormation.css";
import "./components/online/Online.css";
import { startSchoolPage } from "./course/startSchoolPage";
import { bindOnline } from "./components/online/onlineControls";

const { dock, search } = startSchoolPage("/preparation-examen-en-ligne");
bindOnline(search, visible => dock.classList.toggle("vr-inview", visible));
