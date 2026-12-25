import { describe, expect, it } from "vitest";
import { publicPagePath } from "../lib/analytics";

describe("adresse envoyée à la mesure d'audience", () => {
  it("retire le jeton personnel du lien de désinscription", () => {
    expect(publicPagePath("/unsubscribe", "?token=3f0c9a52-1111-4222-8333-444455556666")).toBe("/unsubscribe");
  });
  it("garde les paramètres de campagne", () => {
    expect(publicPagePath("/unsubscribe", "?utm_source=mail&token=abc", "#haut")).toBe("/unsubscribe?utm_source=mail#haut");
  });
  it("conserve le devis et sa campagne sans reprendre les coordonnées ni le texte du message", () => {
    expect(publicPagePath("/contact", "?projet=pratique-en-ligne&metier=taxi&message=prive&email=test@example.com&utm_source=guide", "#formulaire"))
      .toBe("/contact?projet=pratique-en-ligne&metier=taxi&utm_source=guide#formulaire");
    expect(publicPagePath("/contact/", "?projet=libre&phone=0639980001&metier=aucun&objectif=premiere-carte", "#contenu-prive"))
      .toBe("/contact/?objectif=premiere-carte");
  });
  it("retire un fragment qui porte des valeurs", () => {
    expect(publicPagePath("/admin", "", "#access_token=abc&type=recovery")).toBe("/admin");
  });
});
