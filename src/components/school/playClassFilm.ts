// Même lecteur pour la page statique et la navigation React. Le lien MP4
// fonctionne sans JavaScript et le navigateur ne reçoit aucune source avant le clic.
export function playClassFilm(event: MouseEvent, link: HTMLAnchorElement) {
  if (event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
  event.preventDefault();
  if (link.hidden) return;
  const poster = link.querySelector("img")!;
  const status = link.parentElement!.querySelector<HTMLElement>('[role="status"]')!;
  const video = document.createElement("video");
  video.controls = true;
  video.playsInline = true;
  video.muted = true;
  video.tabIndex = 0;
  video.setAttribute("aria-label", link.getAttribute("aria-label") ?? poster.alt);
  video.poster = poster.src;
  video.width = Number(poster.getAttribute("width"));
  video.height = Number(poster.getAttribute("height"));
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
