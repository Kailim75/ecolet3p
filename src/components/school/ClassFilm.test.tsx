import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ClassFilm from "./ClassFilm";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each(["cours-montrouge", "immersion-ecole"] as const)("charge %s seulement à la demande et permet un nouvel essai", name => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  const { container } = render(<ClassFilm name={name} />);
  const link = screen.getByRole("link", { name: /s · Sans son/ });
  expect(link).toHaveAttribute("href", `/videos/${name}.mp4`);
  expect(link.querySelector("img")).toHaveAttribute("src", `/videos/${name}.webp`);
  expect(container.querySelector("video")).toBeNull();

  fireEvent.click(link);
  const video = container.querySelector("video")!;
  expect(video.src).toBe(new URL(`/videos/${name}.mp4`, location.href).href);
  expect(video).toHaveAttribute("controls");
  expect(video).toHaveAttribute("playsinline");
  expect(video).toHaveAccessibleDescription(/élèves/);
  expect(video).toHaveFocus();
  expect(play).toHaveBeenCalledOnce();

  fireEvent.error(video);
  expect(container.querySelector("video")).toBeNull();
  expect(link).toHaveFocus();
  expect(screen.getByRole("status")).toHaveTextContent("Vidéo indisponible");
  fireEvent.click(link);
  expect(screen.getByRole("status")).toBeEmptyDOMElement();
  expect(play).toHaveBeenCalledTimes(2);
});

it("attend l’approche du lecteur pour demander la miniature, sans charger le film", () => {
  let notify: (entries: { isIntersecting: boolean }[]) => void;
  const disconnect = vi.fn();
  vi.stubGlobal("IntersectionObserver", class {
    constructor(callback: typeof notify) { notify = callback; }
    observe() {}
    disconnect = disconnect;
  });
  const { container } = render(<ClassFilm name="cours-montrouge" />);
  notify!([{ isIntersecting: false }]);
  expect(container.querySelector("img")).toBeNull();
  notify!([{ isIntersecting: true }]);
  expect(container.querySelector("img")).toHaveAttribute("src", "/videos/cours-montrouge.webp");
  expect(disconnect).toHaveBeenCalled();
  expect(container.querySelector("video")).toBeNull();
});
