// Les liens restent de vraies images accessibles sans JavaScript.
// Les grands formats ne sont chargés qu'à l'ouverture de chaque photo.
export function installGallery() {
  const section = document.getElementById("photos");
  const modal = section?.querySelector("dialog");
  if (!section || !modal?.showModal) return;
  const links = Array.from(section.querySelectorAll<HTMLAnchorElement>("a[data-photo]"));
  const image = modal.querySelector("img")!;
  const caption = modal.querySelector("figcaption")!;
  const controller = new AbortController();
  const options = { signal: controller.signal };
  let index = 0;
  let trigger: HTMLElement | undefined;

  function show(next: number) {
    index = (next + links.length) % links.length;
    const link = links[index];
    image.alt = link.querySelector("img")!.alt;
    image.src = link.href;
    caption.textContent = (index + 1) + " / " + links.length + "  ·  " + image.alt;
  }

  links.forEach((link, i) => {
    link.addEventListener("click", event => {
      if (event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
      event.preventDefault();
      trigger = link;
      show(i);
      modal.showModal();
    }, options);
  });
  modal.querySelector("[data-next]")!.addEventListener("click", () => show(index + 1), options);
  modal.querySelector("[data-prev]")!.addEventListener("click", () => show(index - 1), options);
  modal.querySelector("[data-close]")!.addEventListener("click", () => modal.close(), options);
  modal.addEventListener("keydown", event => {
    if (event.key === "ArrowRight") show(index + 1);
    else if (event.key === "ArrowLeft") show(index - 1);
    else return;
    event.preventDefault();
  }, options);
  modal.addEventListener("close", () => {
    image.removeAttribute("src");
    trigger?.focus({ preventScroll: true });
  }, options);
  return () => controller.abort();
}
