import "./siteBootstrap";
import "./course/renewalStart.css";
import { lazy, Suspense } from "react";
import { createRoot } from "react-dom/client";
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
createRoot(root).render(<HelmetProvider><BrowserRouter><AnalyticsProvider>
  <DirectHome />
</AnalyticsProvider></BrowserRouter></HelmetProvider>);
