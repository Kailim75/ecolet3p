// Contrôle de préparation au lancement, indépendant des compilations d'aperçu.
import { readFileSync } from "node:fs";
import { join } from "node:path";

const { nom, adresse, site, adhesionConfirmee } =
  JSON.parse(readFileSync("src/data/mediation.json", "utf8"));
const url = URL.canParse(site) && new URL(site);
if (adhesionConfirmee !== true || !nom.trim() || !adresse.trim() ||
    !url || url.protocol !== "https:" || url.username || url.password) {
  console.error("Avant publication, confirmer l’adhésion du centre et renseigner le nom, l’adresse et le site du médiateur dans src/data/mediation.json.");
  process.exitCode = 1;
} else {
  const htmlText = s => s.replaceAll("&", "&amp;").replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#x27;");
  for (const page of ["cgv", "mentions-legales"]) {
    const html = readFileSync(join("dist", page, "index.html"), "utf8");
    if (![htmlText(nom), htmlText(adresse), 'href="' + htmlText(site) + '"'].every(item => html.includes(item))
        || html.includes("médiateur de la consommation de l’école restent à confirmer")) {
      console.error("Coordonnées non vérifiées dans la page compilée /" + page);
      process.exitCode = 1;
    }
  }
  if (!process.exitCode) console.log("Coordonnées présentes sur les deux pages. Comparer les pièces de Campus à la convention d’adhésion en vigueur.");
}
