// main.tsx - Application entry point - v2.1
import React from "react";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";
import { previewEntry } from "./components/preview52/entry";

// The editor uses Vite dev. The separate Lovable preview can serve a build.
// Only this project's preview host may display the demo in a compiled build.
// Admin and unrelated routes still use App. Use ?site=actuel to compare.
const isPreview = import.meta.env.DEV || window.location.hostname === "preview--ecolet3p.lovable.app";
const StorefrontPreview = isPreview && previewEntry(window.location)
  ? React.lazy(() => import("./components/preview52/Storefront"))
  : null;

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

createRoot(rootElement).render(
  <React.StrictMode>
    <HelmetProvider>
      {StorefrontPreview ? (
        <React.Suspense fallback={<p role="status">Chargement de l’aperçu…</p>}>
          <StorefrontPreview />
        </React.Suspense>
      ) : <App />}
    </HelmetProvider>
  </React.StrictMode>
);
