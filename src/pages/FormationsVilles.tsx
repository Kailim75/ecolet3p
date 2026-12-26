import Local from "@/publicSite/Local";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function FormationsVilles() {
  const path = "/formations/villes";
  const title = useDynamicH1("/formations/villes", pageInfo(path).h1);
  return <Local path={path} title={title} />;
}
