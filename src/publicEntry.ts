import "./siteBootstrap";
import "./course/renewalStart.css";
import "./components/layout/HomeFooter.css";
import "./components/preview52/fonts.css";
import "./components/formations/Renewal.css";
import "./publicSite/public.css";
import "./publicSite/local.css";
import "./publicSite/blog.css";
import "./publicSite/tools.css";
import { startSchoolPage } from "./course/startSchoolPage";
import { bindPublic } from "./publicSite/controls";

const page = document.querySelector<HTMLElement>(".public-site")!;
startSchoolPage(page.dataset.page!);
bindPublic(page, true);
