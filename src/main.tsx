// main.tsx - Application entry point - v2.1
import React from "react";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import { previewFetch, siteLeadMode } from "./lib/sitePreview";
import "./index.css";

if (siteLeadMode() === "simulate") {
  window.fetch = previewFetch(window.fetch.bind(window));
}

// DEV/PREVIEW SAFETY: if a Service Worker ever cached Vite module URLs, it can cause
// mixed React instances and crash hooks (e.g. "Cannot read properties of null (reading 'useRef')").
// We proactively unregister SW + clear caches in non-PROD before React renders.
if ("serviceWorker" in navigator && !import.meta.env.PROD) {
  (async () => {
    try {
      const regs = await navigator.serviceWorker.getRegistrations();
      const hadRegs = regs.length > 0;
      await Promise.all(regs.map((r) => r.unregister()));

      const keys = await caches.keys();
      if (keys.length) {
        await Promise.all(keys.map((k) => caches.delete(k)));
      }

      // If a SW was controlling this page, a reload is required to fully detach it.
      // Guard to avoid reload loops.
      const reloaded = sessionStorage.getItem("sw_cleanup_reloaded") === "1";
      if ((hadRegs || navigator.serviceWorker.controller) && !reloaded) {
        sessionStorage.setItem("sw_cleanup_reloaded", "1");
        window.location.reload();
      }
    } catch (e) {
      // Non-blocking: app can still run without cleanup.
      console.warn("SW cleanup failed (non-blocking):", e);
    }
  })();
}

// Ne plus enregistrer de Service Worker : /sw.js est un kill-switch qui recharge la page
// à l'activation ; l'enregistrer à chaque visite provoquait un rechargement à l'ouverture.
// On se contente de désinscrire les anciens SW encore présents chez les visiteurs.
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  navigator.serviceWorker.getRegistrations()
    .then((regs) => regs.forEach((r) => r.unregister()))
    .catch(() => {});
}

// Le bloc de repli .seo-fallback (servi aux robots sans JavaScript) n'était que masqué
// par CSS une fois l'application affichée : son H1 restait dans le DOM rendu, soit deux
// H1 par page pour Google. On le retire dès que #root reçoit du contenu.
const rootElement = document.getElementById("root")!;
new MutationObserver((_, observer) => {
  if (rootElement.childElementCount === 0) return;
  document.querySelector(".seo-fallback")?.remove();
  observer.disconnect();
}).observe(rootElement, { childList: true });

function mount(VtcPage?: React.ComponentType) {
  createRoot(rootElement).render(
    <React.StrictMode>
      <HelmetProvider>
        <App VtcPage={VtcPage} />
      </HelmetProvider>
    </React.StrictMode>
  );
}

// Conserver le cours lisible jusqu'au chargement de son module interactif.
// Les autres entrées du site gardent leur chargement habituel.
if (rootElement.dataset.vtcPrerender) {
  import("./pages/FormationContinueVTC").then(({ default: Page }) => mount(Page), () => {
    // Réseau coupé : conserver la fiche et le lien d’appel du HTML.
    rootElement.querySelectorAll("button, [aria-haspopup=dialog]").forEach(node => node.setAttribute("hidden", ""));
  });
} else {
  mount();
}
