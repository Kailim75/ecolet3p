import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import pages from "@/data/seoPages.json";
import campus from "@/data/t3pCampus.json";
import tarifs from "@/data/tarifs.json";

const page = (file: string) => readFileSync("src/pages/" + file + ".tsx", "utf8");

it.each(["CGV", "LegalMentions", "PrivacyPolicy"])("identifie l’entreprise et le nom commercial sur %s", name => {
  expect(page(name)).toMatch(/DROP ACADEMY.{0,160}École T3P/s);
});

it("distingue les frais de premier passage, la reprise et le contrat individuel", () => {
  const cgv = page("CGV");
  expect(cgv).toContain("y compris en ligne");
  expect(cgv).toContain("retour en cours");
  expect(cgv).toContain("véhicule pour le deuxième passage");
  expect(cgv).toContain("nouveaux frais d’examen CMA restent à votre charge");
  expect(cgv).toContain("premier versement est limité à 30 %");
  expect(cgv).not.toContain("acompte de 30 % est requis à l'inscription");
});

it.each(["taxi", "vtc", "vmdtr"] as const)("sépare les tarifs de la page %s", job => {
  const seo = pages[`/formations/${job}` as const];
  expect(seo.title).toContain(tarifs.initiale + " €");
  expect(seo.title).toContain(campus.prixFormationEnLigne + " €");
  expect(seo.h1).toContain("Montrouge (" + tarifs.initiale + " €)");
  expect(seo.h1).toContain("en ligne (" + campus.prixFormationEnLigne + " €)");
  expect(seo.description).toMatch(/sur devis|hors pratique/);
});
