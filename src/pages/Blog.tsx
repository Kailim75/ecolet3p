import Blog from "@/publicSite/Blog";
import { pageInfo } from "@/publicSite/meta";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

export default function BlogPage() {
  const path = "/blog";
  const title = useDynamicH1("/blog", pageInfo(path).h1);
  return <Blog path={path} title={title} />;
}
