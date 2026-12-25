import Guide from "@/publicSite/Guide";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function GuideFormation() {
  const path = "/guide-formation";
  const title = useDynamicH1("/guide-formation", pageInfo(path).h1);
  return <Guide path={path} title={title} />;
}
