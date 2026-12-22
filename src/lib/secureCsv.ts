// Ne jamais laisser un tableur interpréter une saisie comme une formule.
function csvCell(value: unknown): string {
  const text = String(value ?? "").replace(/[\r\n\t]+/g, " ");
  // Détecter aussi les espaces, caractères de contrôle et variantes pleine chasse.
  const formula = /^[\s\p{Cc}\p{Cf}]*[=+@-]/u.test(text.normalize("NFKC"));
  return `"${formula ? "'" : ""}${text.replace(/"/g, '""')}"`;
}

export function secureCsv(rows: readonly object[]): string {
  if (!rows.length) return "";
  const fields = Object.keys(rows[0]);
  const lines = rows.map(row => fields.map(field => csvCell(Reflect.get(row, field))).join(","));
  return [fields.map(csvCell).join(","), ...lines].join("\r\n");
}
