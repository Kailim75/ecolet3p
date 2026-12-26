import { Service } from "@/publicSite/Services";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function AideAdministrativeCreationEntreprise() {
  const path = "/aide-administrative-creation-entreprise";
  const title = useDynamicH1("/aide-administrative-creation-entreprise", pageInfo(path).h1);
  return <Service path={path} title={title} />;
}
