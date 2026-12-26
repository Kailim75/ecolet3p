import { Service } from "@/publicSite/Services";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function AccompagnementGestionActivite() {
  const path = "/accompagnement-gestion-activite";
  const title = useDynamicH1("/accompagnement-gestion-activite", pageInfo(path).h1);
  return <Service path={path} title={title} />;
}
