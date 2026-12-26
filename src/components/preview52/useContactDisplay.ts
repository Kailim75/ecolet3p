import { useSyncExternalStore } from "react";
import { siteLeadMode } from "@/lib/sitePreview";

// L'origine et le mode sont fixes pour la durée de la page. Seul l'affichage
// des liens et du bandeau passe du HTML statique au mode de l'hôte réel.
// Les envois continuent de vérifier directement siteLeadMode.
const subscribe = () => () => undefined;
const staticMode = () => "simulate" as const;

export function useContactDisplay() {
  return useSyncExternalStore(subscribe, siteLeadMode, staticMode);
}
