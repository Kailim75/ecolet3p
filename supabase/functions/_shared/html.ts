// Texte saisi par un visiteur, rendu inoffensif avant insertion dans un e-mail HTML.
const ENTITIES: Record<string, string> = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export const escapeHtml = (value: unknown, max = 500): string =>
  String(value ?? "").slice(0, max).replace(/[&<>"']/g, (c) => ENTITIES[c]);

// Objet d'e-mail : une seule ligne, sans caractère de contrôle.
export const oneLine = (value: unknown, max = 120): string =>
  String(value ?? "").replace(/[\u0000-\u001f\u007f]+/g, " ").trim().slice(0, max);

export const isEmail = (value: unknown): value is string =>
  typeof value === "string" && value.length <= 254 &&
  /^[^\s@<>,;"']+@[^\s@<>,;"']+\.[^\s@<>,;"']{2,}$/.test(value);
