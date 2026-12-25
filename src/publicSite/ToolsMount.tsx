// Le prérendu inclut uniquement les classes de la coque publique.
import "@/index.css";
import {createRoot} from "react-dom/client";
import {flushSync} from "react-dom";
import {BrowserRouter, Router, createPath, type To, type Navigator} from "react-router-dom";
import {Toaster} from "@/components/ui/toaster";

// Les liens des simulateurs, y compris les dialogues rendus dans body,
// ouvrent le reste du site en navigation normale.
const href = (to: To) => typeof to === "string" ? to : createPath(to);
const navigation: Navigator = {
  createHref: href,
  go: delta => window.history.go(delta),
  push: to => window.location.assign(href(to)),
  replace: to => window.location.replace(href(to)),
};

async function content(tool: string) {
  if (tool === "results") {
    const {ResultsPanel} = await import("@/pages/Resultats");
    return <ResultsPanel />;
  }
  if (tool === "card") {
    const {CardChecklist} = await import("@/pages/MaCarteProfessionnelle");
    return <CardChecklist embedded />;
  }
  if (tool === "income") {
    const {IncomeSimulator} = await import("@/pages/SimulateurRevenus");
    return <IncomeSimulator />;
  }
  const {default: Audit} = await import("@/components/home-v2/AuditRentabiliteModule");
  return <Audit />;
}

export async function mountTool(host: HTMLElement, tool: string, signal: AbortSignal) {
  const view = await content(tool);
  if (signal.aborted) return;
  const root = createRoot(host);
  // Seul le sélecteur de métier de la carte utilise la navigation interne.
  // Les ancres doivent être présentes avant que le contrôleur replace le focus.
  flushSync(() => root.render(tool === "card"
    ? <BrowserRouter future={{v7_startTransition:true,v7_relativeSplatPath:true}}>{view}</BrowserRouter>
    : <Router location={window.location} navigator={navigation}>
      {view}
      {tool === "income" && !document.querySelector('[aria-label^="Notifications"]') && <Toaster/>}
    </Router>
  ));
  signal.addEventListener("abort", () => {
    host.hidden = true;
    queueMicrotask(() => root.unmount());
  }, {once:true});
}
