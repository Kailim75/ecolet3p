import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import ClassFilm from "./ClassFilm";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

it.each(["cours-montrouge", "immersion-ecole"] as const)("charge %s seulement à la demande et permet un nouvel essai", name => {
  const play = vi.spyOn(HTMLMediaElement.prototype, "play").mockResolvedValue();
  const { container } = render(<ClassFilm name={name} />);
  const link = screen.getByRole("link", { name: /secondes sans son/ });
  expect(link).toHaveAttribute("href", `/videos/${name}.mp4`);
  expect(screen.getByRole("img")).toHaveAttribute("loading", "lazy");
  expect(container.querySelector("video")).toBeNull();

  fireEvent.click(link);
  const video = container.querySelector("video")!;
  expect(video.src).toBe(new URL(`/videos/${name}.mp4`, location.href).href);
  expect(video).toHaveAttribute("controls");
  expect(video).toHaveAttribute("playsinline");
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
