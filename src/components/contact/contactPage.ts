import { analytics } from "@/lib/analytics";

/** Même comportement en arrivée directe et en navigation interne. */
export function bindContactPage(setInView: (visible: boolean) => void) {
  const email = document.querySelector('.contact-page #acces a[href^="mailto:"]');
  const onEmail = () => analytics.trackEmailClick();
  email?.addEventListener("click", onEmail);
  const target = document.querySelector(".contact-page #formulaire");
  let observer: IntersectionObserver | undefined;
  if (target && typeof IntersectionObserver !== "undefined") {
    // Lorsque le formulaire atteint la barre, « Écrire à l’école » est déjà visible.
    observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting),
      { rootMargin: "-100px 0px -78px" });
    observer.observe(target);
  }
  return () => {
    observer?.disconnect();
    email?.removeEventListener("click", onEmail);
  };
}
