import "./siteBootstrap";
import "./course/renewalStart.css";
import { lazy, Suspense } from "react";
import { createRoot, hydrateRoot } from "react-dom/client";
import { BrowserRouter, useLocation } from "react-router-dom";
import { HelmetProvider } from "react-helmet-async";
import AnalyticsProvider from "./components/analytics/AnalyticsProvider";
import CookieConsent from "./components/CookieConsent";
import Index from "./pages/Index";

const App = lazy(async () => {
  await import("./index.css");
  return import("./App");
});
export function DirectHome() {
  const { pathname } = useLocation();
  if (pathname !== "/") {
    return <Suspense fallback={<p role="status">Chargement…</p>}><App /></Suspense>;
  }
  return <><Index /><CookieConsent /></>;
}

// L’hébergeur utilise aussi index.html pour les anciennes URL et l’espace
// privé. Ne jamais interpréter une adresse inconnue comme la page d’accueil.
const root = document.getElementById("root")!;
document.querySelector("script[data-home-schema]")?.remove();
if (location.pathname !== "/") {
  root.replaceChildren();
  document.querySelectorAll('link[rel="canonical"]').forEach(tag => tag.remove());
  document.title = "École T3P";
}
const home = <HelmetProvider><BrowserRouter><AnalyticsProvider>
  <DirectHome />
</AnalyticsProvider></BrowserRouter></HelmetProvider>;

// Le HTML de l'accueil standard est déjà complet. Le conserver évite de
// reconstruire la page et de recalculer tous les styles au démarrage.
// Les liens de campagne, projets et ancres ont leur propre rendu initial.
if (location.pathname === "/" && !location.search && !location.hash
  && root.querySelector(".school-home #planning")) {
  hydrateRoot(root, home);
} else {
  createRoot(root).render(home);
}
