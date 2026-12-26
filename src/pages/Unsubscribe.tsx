import Tools from "@/publicSite/Tools";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function Unsubscribe() {
  const path = "/unsubscribe";
  const title = useDynamicH1("/unsubscribe", pageInfo(path).h1);
  return <Tools path={path} title={title} />;
}
