import { act, fireEvent, within } from "@testing-library/react";
import { hydrateRoot, type Root } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { expect, it, vi } from "vitest";
import { siteLeadMode } from "@/lib/sitePreview";
import ContactLink from "./ContactLink";

vi.mock("@/lib/sitePreview", () => ({ siteLeadMode: vi.fn() }));

it.each(["simulate", "test", "live"] as const)("réutilise le HTML et adapte les contacts au mode %s", async mode => {
  const preview = vi.fn();
  const content = <nav>
    <ContactLink channel="call" onPreview={preview} />
    <ContactLink channel="whatsapp" onPreview={preview} />
  </nav>;
  const container = document.createElement("div");
  document.body.append(container);
  const onRecoverableError = vi.fn();
  let root: Root | undefined;
  try {
    vi.mocked(siteLeadMode).mockReturnValue("simulate");
    container.innerHTML = renderToString(content);
    const nav = container.firstElementChild;
    expect(container.querySelector("a")).toBeNull();
    vi.mocked(siteLeadMode).mockReturnValue(mode);
    await act(async () => { root = hydrateRoot(container, content, { onRecoverableError }); });
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(container.firstElementChild).toBe(nav);
    const controls = within(container);
    if (mode === "live") {
      expect(controls.getByRole("link", { name: "Appeler" })).toHaveAttribute("href", "tel:+33188750555");
      expect(controls.getByRole("link", { name: "WhatsApp" }).getAttribute("href")).toMatch(/^https:\/\/wa\.me\//);
    } else {
      expect(controls.queryByRole("link")).toBeNull();
      fireEvent.click(controls.getByRole("button", { name: "Appeler" }));
      expect(preview).toHaveBeenCalledOnce();
    }
  } finally {
    act(() => root?.unmount());
    container.remove();
  }
});
