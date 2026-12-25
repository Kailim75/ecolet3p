import Guide from "@/publicSite/Guide";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function GuideFormationPDF() {
  const path = "/guide-formation/pdf";
  const title = useDynamicH1("/guide-formation/pdf", pageInfo(path).h1);
  return <Guide path={path} title={title} />;
}
