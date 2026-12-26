import { Navigate, useLocation } from "react-router-dom";
import { withCampaign } from "@/components/formations/courseLinks";

// Ne conserver que les sections présentes sur la page d’arrivée.
function isPublicSection(to: string, hash: string) {
  if (to === "/audit-rentabilite") return /^#(contenu|outil|acces)$/.test(hash);
  if (to.startsWith("/formations/")) {
    return /^#(contenu|sessions|objectif|tarifs|en-ligne|programme|questions|acces)$/.test(hash);
  }
  return /^#(contenu|demande|programme|tarifs|questions|acces)$/.test(hash);
}

// Les anciennes adresses peuvent encore recevoir des visites depuis une annonce.
export default function CampaignRedirect({ to }: { to: string }) {
  const { search, hash } = useLocation();
  const section = isPublicSection(to, hash) ? hash : "";
  return <Navigate to={withCampaign(to + section, search)} replace />;
}
