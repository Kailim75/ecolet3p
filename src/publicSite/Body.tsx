import Blog from "./Blog";
import Tools from "./Tools";
import Local from "./Local";
import Guide from "./Guide";
import { Service, Renewal } from "./Services";
import { Missing } from "./Frame";
import Legal from "@/pages/LegalMentions";
import Privacy from "@/pages/PrivacyPolicy";
import Rules from "@/pages/ReglementInterieur";
import Terms from "@/pages/CGV";
import Numbers from "@/pages/NosChiffres";
import Evening from "@/pages/FormuleSoiree";

const documents: Record<string, () => JSX.Element> = {
  "/cgv": Terms, "/mentions-legales": Legal, "/politique-de-confidentialite": Privacy,
  "/reglement-interieur": Rules, "/nos-chiffres": Numbers, "/404": Missing,
  "/formations/formule-soiree": Evening,
};
export default function Body({path, title}: {path:string; title:string}) {
  const props = { path, title };
  const Static = documents[path];
  if (Static) return <Static />;
  if (path.startsWith("/guide-formation")) return <Guide {...props} />;
  if (path.startsWith("/blog")) return <Blog {...props} />;
  if (path === "/formations/renouvellement" || path === "/renouvellement-carte-professionnelle") return <Renewal {...props} />;
  if (["/formation-accessibilite-pmr", "/accompagnement-gestion-activite", "/aide-administrative-creation-entreprise", "/stage-recuperation-points", "/formations/anglais-professionnel"].includes(path)) return <Service {...props} />;
  if (path.startsWith("/formations/")) return <Local {...props} />;
  return <Tools {...props} />;
}
