import { useRef } from "react";

// Les anciens navigateurs mobiles disposent de getRandomValues avant randomUUID.
function newLeadId(): string {
  if (typeof crypto.randomUUID === "function") return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  return Array.from(bytes, (b, i) =>
    ([4, 6, 8, 10].includes(i) ? "-" : "") + b.toString(16).padStart(2, "0")
  ).join("");
}

/** Une réponse perdue doit laisser le même identifiant à la prochaine tentative.
 * La comparaison reste en mémoire dans le formulaire, jamais dans le stockage du navigateur. */
export function useLeadAttempt() {
  const pending = useRef<{ key: string; id: string } | null>(null);
  return {
    idFor(record: object): string {
      const key = JSON.stringify(record);
      if (pending.current?.key !== key) pending.current = { key, id: newLeadId() };
      return pending.current.id;
    },
    complete() {
      pending.current = null;
    },
  };
}
