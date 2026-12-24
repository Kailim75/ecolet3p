import common from "./tailwind.config";

// Seules les classes réellement utilisées dès l'arrivée. Les fenêtres de
// demande et de paiement récupèrent le reste à leur première ouverture.
export default {
  ...common,
  content: [
    "./src/course/**/*.{tsx,ts}",
    "./src/renewalEntry.tsx",
    "./src/components/layout/{Header,Footer,CallbackLink}.tsx",
    "./src/components/formations/RenewalContent.tsx",
    "./src/components/CookieConsent.tsx",
    "./src/components/ui/button.tsx",
  ],
};
