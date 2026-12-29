import "./MobileHelp.css";

// Commun aux pages React et aux fiches prérendues sans React.
export function bindMobileHelp(panel: HTMLDetailsElement) {
  function dismiss(event: Event) {
    if (panel.open && event.target instanceof Node && !panel.contains(event.target)) panel.open = false;
  }
  function escape(event: KeyboardEvent) {
    if (!panel.open || event.key !== "Escape") return;
    panel.open = false;
    panel.querySelector("summary")?.focus({ preventScroll: true });
  }
  function choose(event: MouseEvent) {
    if (event.target instanceof Element && event.target.closest("a, button")) panel.open = false;
  }
  document.addEventListener("pointerdown", dismiss);
  document.addEventListener("focusin", dismiss);
  document.addEventListener("keydown", escape);
  panel.addEventListener("click", choose);
  return () => {
    document.removeEventListener("pointerdown", dismiss);
    document.removeEventListener("focusin", dismiss);
    document.removeEventListener("keydown", escape);
    panel.removeEventListener("click", choose);
  };
}
