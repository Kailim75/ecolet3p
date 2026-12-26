import { bindBlog } from "./blogControls";
import { bindTools } from "./toolsControls";
import { bindLocal } from "./localControls";
import { withCampaign } from "@/components/formations/courseLinks";
import { isSitePreview } from "@/lib/sitePreview";

export function bindPublic(root: HTMLElement, staticPage: boolean) {
  const life = new AbortController();
  const { signal } = life;
  const clear = [bindBlog(root), bindLocal(root), bindTools(root)];
  let busy = false;
  const main = root.querySelector("main")!;
  if (!staticPage && location.search) main.querySelectorAll<HTMLAnchorElement>('a[href^="/"]').forEach(link => {
    if (link.closest(".vr-contacts")) return;
    const dest = link.dataset.original ?? link.getAttribute("href")!;
    if (dest.startsWith("//")) return;
    link.dataset.original = dest;
    link.setAttribute("href", withCampaign(dest, location.search));
  });
  function status(message: string) {
    const p = document.createElement("p");
    p.className = "vr-network";
    p.role = "status";
    p.textContent = message;
    main.append(p);
    window.setTimeout(() => p.remove(), 4800);
    return p;
  }
  main.addEventListener("click", async event => {
    const target = event.target instanceof Element && event.target.closest<HTMLElement>("button,a");
    if (!target || event.defaultPrevented) return;
    if (target.matches('[href^="tel:"],[href^="mailto:"],[href^="https://wa.me/"]') && isSitePreview()) {
      event.preventDefault();
      status("Essai privé. Aucun appel ni message envoyé.");
      return;
    }
    const { print, simulate, register, pay } = target.dataset;
    if (print !== undefined) { window.print(); return; }
    const simulation = staticPage && simulate !== undefined;
    if (!simulation && !register && !pay) return;
    event.preventDefault();
    if (busy) return;
    busy = true;
    const loading = status("Ouverture…");
    const done = () => { busy = false; };
    try {
      if (simulation) {
        const { showSimulation } = await import("./Simulation");
        if (!signal.aborted) showSimulation(target, done);
      } else {
        const { showCatalogueDialog } = await import("@/components/catalogue/dialog");
        if (!signal.aborted) showCatalogueDialog({ type: pay ? "payment" : "register", id: (register ?? pay)! }, target, done);
      }
    } catch {
      done();
      status("Ouverture impossible. Réessayez ou appelez le 01 88 75 05 55.");
    } finally { loading.remove(); }
  }, {signal});
  const hash = location.hash;
  if (hash && hash !== "#outil") {
    let preserve = true;
    const stop = () => { preserve = false; };
    for (const name of ["pointerdown","wheel","keydown","touchstart","hashchange"])
      window.addEventListener(name, stop, { passive:true, signal, once:true });
    void Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(() => {
      if (preserve && !signal.aborted && hash === location.hash)
        document.getElementById(hash.slice(1))?.scrollIntoView?.({behavior:"instant"});
    }));
  }
  return () => { life.abort(); clear.forEach(fn => fn()); };
}
