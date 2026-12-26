import "./siteBootstrap";
import { lazy, Suspense, useState, useEffect } from "react";
import { hydrateRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import { BrowserRouter, useLocation, Routes, Route } from "react-router-dom";
import AnalyticsProvider from "./components/analytics/AnalyticsProvider";
import ScrollToHash from "./components/layout/ScrollToHash";
import CookieConsent from "./components/CookieConsent";
import PasserelleVtcTaxi from "./pages/PasserelleVtcTaxi";
import InitialFormation from "./components/formations/InitialFormation";
import type { Job } from "./components/preview52/types";
import { useServiceWorker } from "./hooks/useServiceWorker";
import "./index.css";

const App = lazy(() => import("./App"));
const Messages = lazy(() => import("./components/layout/RenewalMessages").catch(() => ({ default: () => null })));


export function DirectInitial() {
  // Les notifications ne sont utiles qu’après une interaction (essai ou paiement).
  const [messages, setMessages] = useState(false);
  useEffect(() => {
    const enable = () => setMessages(true);
    document.addEventListener("pointerdown", enable, { once: true });
    document.addEventListener("keydown", enable, { once: true });
    document.addEventListener("click", enable, { once: true });
    return () => {
      document.removeEventListener("pointerdown", enable);
      document.removeEventListener("keydown", enable);
      document.removeEventListener("click", enable);
    };
  }, []);
  const location = useLocation();
  const { pathname } = location;
  const [hydrated, setHydrated] = useState(() => !location.search && !location.hash && navigator.onLine);
  useEffect(() => setHydrated(true), []);
  const { isOffline } = useServiceWorker();
  const job = /^\/formations\/(vtc|taxi|vmdtr)\/?$/.exec(pathname)?.[1] as Job | undefined;
  const bridge = /^\/(?:passerelles\/(?:vtc|taxi|vmdtr)|passerelle-vtc-taxi)\/?$/.test(pathname);
  if (!job && !bridge) {
    return <Suspense fallback={<p role="status">Chargement…</p>}><App /></Suspense>;
  }
  return <>
    {/* Le HTML généré ne contient aucun paramètre de campagne. React
        personnalise les liens à l’activation sans reconstruire la fiche. */}
    <Routes location={hydrated ? location : pathname}>
      <Route path="*" element={job ? <InitialFormation key={job} job={job} /> : <PasserelleVtcTaxi />} />
    </Routes>
    <ScrollToHash />
    <CookieConsent />
    {messages && <Suspense fallback={null}><Messages /></Suspense>}
    {hydrated && isOffline && <p className="vr-network" role="status">Connexion interrompue. Vérifiez les places auprès de l’école.</p>}
  </>;
}

const root = document.getElementById("root")!;
const page = <HelmetProvider><BrowserRouter><AnalyticsProvider>
  <DirectInitial />
</AnalyticsProvider></BrowserRouter></HelmetProvider>;
hydrateRoot(root, page);
