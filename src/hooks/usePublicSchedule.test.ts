import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, expect, it, vi } from "vitest";
import { fetchPublicSessions, type PublicSession } from "@/lib/publicSessions";
import { usePublicSchedule } from "./usePublicSchedule";

vi.mock("@/lib/publicSessions", () => ({ fetchPublicSessions: vi.fn() }));
const fetch = vi.mocked(fetchPublicSessions);
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.resetAllMocks();
});
it("actualise à deux minutes, retire la date absente et arrête la lecture au démontage", async () => {
  vi.useFakeTimers();
  fetch.mockResolvedValueOnce([{ id: "ancien" } as PublicSession]).mockResolvedValueOnce([]);
  const hook = renderHook(() => usePublicSchedule());
  await act(async () => {});
  expect(hook.result.current.rows[0].id).toBe("ancien");
  await act(async () => { await vi.advanceTimersByTimeAsync(120_000); });
  expect(hook.result.current.rows).toEqual([]);
  hook.unmount();
  await vi.advanceTimersByTimeAsync(120_000);
  expect(fetch).toHaveBeenCalledTimes(2);
});
it("oublie une réponse tardive lors du changement de catégorie et propose de réessayer après une erreur", async () => {
  let resume!: (rows: PublicSession[]) => void;
  fetch.mockImplementationOnce(() => new Promise(resolve => { resume = resolve; }))
    .mockRejectedValueOnce(new Error("Échec du planning"))
    .mockResolvedValueOnce([{ id: "nouveau" } as PublicSession]);
  const hook = renderHook((category: string) => usePublicSchedule(category), { initialProps: "vtc" });
  hook.rerender("continue-taxi");
  await act(async () => resume([{ id: "périmé" } as PublicSession]));
  expect(hook.result.current).toMatchObject({ rows: [], status: "error" });
  await act(async () => hook.result.current.onRetry());
  expect(hook.result.current.rows[0].id).toBe("nouveau");
  expect(fetch).toHaveBeenLastCalledWith({ category: "continue-taxi" });
});
