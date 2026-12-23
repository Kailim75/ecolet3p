import { describe, expect, it } from "vitest";
import { publicPagePath } from "../lib/analytics";

describe("adresse envoyée à la mesure d'audience", () => {
  it("retire le jeton personnel du lien de désinscription", () => {
    expect(publicPagePath("/unsubscribe", "?token=3f0c9a52-1111-4222-8333-444455556666")).toBe("/unsubscribe");
  });
  it("garde les paramètres de campagne", () => {
    expect(publicPagePath("/unsubscribe", "?utm_source=mail&token=abc", "#haut")).toBe("/unsubscribe?utm_source=mail#haut");
  });
  it("retire un fragment qui porte des valeurs", () => {
    expect(publicPagePath("/admin", "", "#access_token=abc&type=recovery")).toBe("/admin");
  });
});
