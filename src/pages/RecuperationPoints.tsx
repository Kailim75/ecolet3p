import { Service } from "@/publicSite/Services";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function RecuperationPoints() {
  const path = "/stage-recuperation-points";
  const title = useDynamicH1("/stage-recuperation-points", pageInfo(path).h1);
  return <Service path={path} title={title} />;
}
