import { describe, expect, it, vi } from "vitest";
import { deliverGuide } from "../../supabase/functions/send-lead-magnet-guide/delivery";

describe("e-mail du guide", () => {
  it.each([
    async () => ({ error: { message: "refus" }, data: { id: "invalide" } }),
    async () => ({ data: null, error: null }),
    async () => { throw new Error("hors ligne"); },
  ])("n’annonce pas un envoi refusé ou non confirmé", async send => {
    const log = vi.fn();
    expect(await deliverGuide(send, log)).toBe(false);
    expect(log).toHaveBeenCalledWith({ status: "failed", error_message: expect.any(String), resend_id: null });
  });

  it("ne traite comme envoyé qu’un message accepté et identifié", async () => {
    const log = vi.fn();
    expect(await deliverGuide(async () => ({ data: { id: "test" } }), log)).toBe(true);
    expect(log).toHaveBeenCalledWith({ status: "sent", error_message: null, resend_id: "test" });
  });
});
