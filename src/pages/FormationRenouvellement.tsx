import { Renewal } from "@/publicSite/Services";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function FormationRenouvellement() {
  const path = "/formations/renouvellement";
  const title = useDynamicH1("/formations/renouvellement", pageInfo(path).h1);
  return <Renewal path={path} title={title} />;
}
