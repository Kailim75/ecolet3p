import { useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { getArticleBySlug } from "@/data/blogArticles";
import { pageInfo } from "./meta";
import Blog from "./Blog";

export default function ArticlePage() {
  const path = useLocation().pathname.replace(/\/+$/, "");
  const item = getArticleBySlug(path.slice(6));
  return <>
    {item && <Helmet><meta property="og:image" content={new URL(item.image, "https://ecolet3p.fr/").href} /></Helmet>}
    <Blog path={path} title={pageInfo(path).h1} />
  </>;
}
