import "./siteBootstrap";
import "./course/renewalStart.css";
import "./components/layout/HomeFooter.css";
import "./components/preview52/fonts.css";
import "./components/formations/Renewal.css";
import "./components/catalogue/Catalogue.css";
import { startSchoolPage } from "./course/startSchoolPage";
import { bindCatalogue } from "./components/catalogue/controls";

const { search } = startSchoolPage("/formations");
bindCatalogue(search);
