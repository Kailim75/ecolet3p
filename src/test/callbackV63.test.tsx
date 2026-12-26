import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { MemoryRouter, useLocation } from "react-router-dom";
import { afterEach, expect, it, vi } from "vitest";
import Header from "@/components/layout/Header";
import MobileStickyBar from "@/components/layout/MobileStickyBar";
import CourseActions from "@/components/formations/CourseActions";

vi.mock("@/hooks/use-mobile", () => ({ useIsMobile: () => true }));
const insert = vi.hoisted(() => vi.fn());
vi.mock("@/integrations/supabase/client", () => ({ supabase: { from: () => ({ insert }) } }));

afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});

function CurrentPage() {
  const { pathname, search, hash } = useLocation();
  return <output data-testid="page">{pathname + search + hash}</output>;
}

const path = "/formations/continue-taxi?utm_source=google#sessions";
it.each(["barre mobile", "fiche", "en-tête", "menu mobile"])(
  "ouvre le rappel depuis la %s et retrouve la même fiche sans navigation",
  async (source) => {
    render(
      <MemoryRouter initialEntries={[path]}>
        <CurrentPage />
        {source === "barre mobile" ? <MobileStickyBar />
          : source === "fiche" ? <CourseActions project={{ kind: "renew", job: "taxi" }} />
          : <Header />}
      </MemoryRouter>,
    );
    const menuButton = screen.queryByRole("button", { name: "Ouvrir le menu" });
    if (source === "menu mobile") fireEvent.click(menuButton!);
    const scope = source === "menu mobile" ? within(screen.getByRole("navigation", { name: "Menu" })) : screen;
    const trigger = scope.getAllByRole("link", { name: "Être rappelé" })[0];
    expect(trigger).toHaveAttribute("href", "/?utm_source=google&objectif=renouvellement&metier=taxi#rappel");
    fireEvent.click(trigger);
    const dialog = await screen.findByRole("dialog", { name: "Être rappelé" });
    expect(dialog).toHaveTextContent("Renouvellement Taxi · 14 h");
    expect(within(dialog).getAllByRole("textbox")).toHaveLength(4);
    expect(screen.getByTestId("page")).toHaveTextContent(path);
    if (source === "menu mobile") fireEvent.keyDown(dialog, { key: "Escape" });
    else fireEvent.click(within(dialog).getByRole("button", { name: "Fermer la fenêtre" }));
    await waitFor(() => expect(source === "menu mobile" ? menuButton : trigger).toHaveFocus());
    expect(screen.queryByRole("dialog")).toBeNull();
    expect(screen.getByTestId("page")).toHaveTextContent(path);
    expect(insert).not.toHaveBeenCalled();
  },
);
