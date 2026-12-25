import { Service } from "@/publicSite/Services";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function FormationAccessibilitePMR() {
  const path = "/formation-accessibilite-pmr";
  const title = useDynamicH1("/formation-accessibilite-pmr", pageInfo(path).h1);
  return <Service path={path} title={title} />;
}
