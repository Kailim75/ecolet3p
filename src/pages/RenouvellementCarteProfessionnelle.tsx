import { Renewal } from "@/publicSite/Services";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function RenouvellementCarteProfessionnelle() {
  const path = "/renouvellement-carte-professionnelle";
  const title = useDynamicH1("/renouvellement-carte-professionnelle", pageInfo(path).h1);
  return <Renewal path={path} title={title} />;
}
