// Le chargement natif différé peut anticiper plusieurs écrans sur mobile.
// Réserver le cadre puis afficher la miniature juste avant son entrée à l’écran.
export function loadFilmPoster(link: HTMLAnchorElement) {
  function load() {
    if (link.querySelector("img")) return;
    const image = new Image();
    image.alt = "";
    image.decoding = "async";
    image.src = link.dataset.poster!;
    link.prepend(image);
  }
  if (typeof IntersectionObserver === "undefined") return load();
  const observer = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    load();
  }, { rootMargin: "320px 0px" });
  observer.observe(link);
  return () => observer.disconnect();
}

// Même lecteur pour la page statique et la navigation React. Le lien MP4
// fonctionne sans JavaScript et le navigateur ne reçoit aucune source avant le clic.
export function playClassFilm(event: MouseEvent, link: HTMLAnchorElement) {
  if (event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  if (link.hidden) return;
  const status = link.parentElement!.querySelector<HTMLElement>('[role="status"]')!;
  const video = document.createElement("video");
  video.controls = true;
  video.playsInline = true;
  video.muted = true;
  video.tabIndex = 0;
  video.setAttribute("aria-label", link.querySelector(".class-film-label")!.textContent!);
  video.setAttribute("aria-describedby", link.getAttribute("aria-describedby")!);
  video.poster = link.dataset.poster!;
  video.style.aspectRatio = link.style.aspectRatio;
  status.textContent = "";
  link.hidden = true;
  link.after(video);
  video.addEventListener("error", () => {
    const focused = document.activeElement === video;
    video.remove();
    link.hidden = false;
    status.textContent = "Vidéo indisponible. Relancez la lecture pour réessayer.";
    if (focused) link.focus({ preventScroll: true });
  }, { once: true });
  video.src = link.href;
  video.focus({ preventScroll: true });
  // Certains navigateurs exigent une seconde action sur leurs propres commandes.
  void video.play().catch(() => {});
}
