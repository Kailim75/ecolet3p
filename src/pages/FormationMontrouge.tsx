import Local from "@/publicSite/Local";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function FormationMontrouge() {
  const path = "/formations/montrouge";
  const title = useDynamicH1("/formations/montrouge", pageInfo(path).h1);
  return <Local path={path} title={title} />;
}
