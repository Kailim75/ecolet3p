// Dossiers de démonstration uniquement en dehors des deux domaines de l'école.
export function isSitePreview() {
  return !import.meta.env.PROD || typeof window === "undefined" ||
    !["https://ecolet3p.fr", "https://www.ecolet3p.fr"].includes(window.location.origin);
}
