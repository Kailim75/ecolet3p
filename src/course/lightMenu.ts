import { openCookieSettings } from "@/lib/cookieConsent";

// Le HTML de la fiche contient déjà les destinations et les libellés de navigation.
export function installMenu(): void {
  const button = document.querySelector<HTMLButtonElement>('header button[aria-controls="menu-mobile"]');
  const menu = document.getElementById("menu-mobile");
  if (!button || !menu || button.dataset.bound) return;
  button.dataset.bound = "true";

  const expanded = (el: Element) => el.getAttribute("aria-expanded") === "true";
  const expand = (el: Element, open: boolean) => {
    el.setAttribute("aria-expanded", String(open));
    el.querySelector("svg")?.classList.toggle("rotate-180", open);
  };

  let current: HTMLButtonElement | null = null;
  let hovered: HTMLButtonElement | null = null;
  function showSubmenu(next: HTMLButtonElement | null) {
    if (next === current) return;
    for (const item of [current, next]) {
      if (!item) continue;
      const open = item === next;
      expand(item, open);
      const classes = item.nextElementSibling!.classList;
      for (const key of ["opacity-100", "scale-y-100", "pointer-events-auto"]) classes.toggle(key, open);
      for (const key of ["invisible", "opacity-0", "scale-y-95", "pointer-events-none"]) classes.toggle(key, !open);
    }
    current = next;
  }
  for (const item of document.querySelectorAll<HTMLButtonElement>("header nav button[aria-expanded]")) {
    const group = item.parentElement!;
    group.addEventListener("mouseenter", () => { hovered = item; showSubmenu(item); });
    group.addEventListener("mouseleave", () => { hovered = null; showSubmenu(null); });
    group.addEventListener("focusout", event => {
      if (current === item && !(event.relatedTarget instanceof Node && group.contains(event.relatedTarget))) showSubmenu(null);
    });
    item.addEventListener("click", event => {
      const firstClick = event.detail > 0 && hovered === item;
      hovered = null;
      showSubmenu(firstClick || current !== item ? item : null);
    });
  }

  let previousOverflow = "";
  const mobile = (open: boolean) => {
    if (menu.hidden !== open) return;
    if (open) previousOverflow = document.body.style.overflow;
    document.body.style.overflow = open ? "hidden" : previousOverflow;
    menu.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    button.setAttribute("aria-label", open ? "Fermer le menu" : "Ouvrir le menu");
    // Conserver le SVG du bandeau et transformer ses deux traits extérieurs en croix.
    button.querySelectorAll("line").forEach((line, i) => {
      if (!i) { line.style.display = open ? "none" : ""; return; }
      line.setAttribute("x1", open ? "6" : "4");
      line.setAttribute("x2", open ? "18" : "20");
      line.setAttribute("y2", open ? (i === 1 ? "18" : "6") : line.getAttribute("y1")!);
    });
  };
  button.addEventListener("click", () => mobile(menu.hidden === true));
  const more = menu.querySelector<HTMLButtonElement>("button[aria-expanded]");
  more?.addEventListener("click", () => {
    const open = !expanded(more);
    expand(more, open);
    more.nextElementSibling?.toggleAttribute("hidden", !open);
  });

  document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || event.defaultPrevented) return;
    if (!menu.hidden) {
      mobile(false);
      button.focus();
    } else if (current) {
      const opener = current;
      showSubmenu(null);
      if (opener.parentElement?.contains(document.activeElement)) opener.focus();
    }
  });
  document.addEventListener("click", event => {
    const link = event.target instanceof Element && event.target.closest("a");
    if (!link) return;
    showSubmenu(null);
    if (!menu.hidden) {
      mobile(false);
      if (link.matches('[aria-haspopup="dialog"]')) button.focus({ preventScroll: true });
    }
  }, true);
  const close = () => { mobile(false); showSubmenu(null); };
  window.addEventListener("pagehide", close);
  window.matchMedia?.("(min-width: 1280px)").addEventListener?.("change", close);

  for (const group of document.querySelectorAll<HTMLElement>(".home-footer-group")) {
    const toggle = group.querySelector("button")!;
    toggle.addEventListener("click", () => {
      group.dataset.open = String(!expanded(toggle));
      toggle.setAttribute("aria-expanded", group.dataset.open);
    });
  }
  document.querySelector(".home-footer-legal button")?.addEventListener("click", openCookieSettings);
}
