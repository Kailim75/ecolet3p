import { Service } from "@/publicSite/Services";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function FormationAnglais() {
  const path = "/formations/anglais-professionnel";
  const title = useDynamicH1("/formations/anglais-professionnel", pageInfo(path).h1);
  return <Service path={path} title={title} />;
}
