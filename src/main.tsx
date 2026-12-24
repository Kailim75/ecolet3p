// main.tsx - Application entry point - v2.1
import React from "react";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./siteBootstrap";
import { BrowserRouter } from "react-router-dom";
import AnalyticsProvider from "./components/analytics/AnalyticsProvider";
import "./index.css";

// Le bloc de repli .seo-fallback (servi aux robots sans JavaScript) n'était que masqué
// par CSS une fois l'application affichée : son H1 restait dans le DOM rendu, soit deux
// H1 par page pour Google. On le retire dès que #root reçoit du contenu.
const rootElement = document.getElementById("root")!;
new MutationObserver((_, observer) => {
  if (rootElement.childElementCount === 0) return;
  document.querySelector(".seo-fallback")?.remove();
  observer.disconnect();
}).observe(rootElement, { childList: true });

createRoot(rootElement).render(
  <React.StrictMode>
    <HelmetProvider>
      <BrowserRouter>
        <AnalyticsProvider><App /></AnalyticsProvider>
      </BrowserRouter>
    </HelmetProvider>
  </React.StrictMode>
);
