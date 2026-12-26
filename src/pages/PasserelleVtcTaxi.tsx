import { useLocation } from "react-router-dom";
import BridgeFormation from "@/components/formations/BridgeFormation";
import { indexPath, indexSeo, bridgeIndexSchema } from "@/data/initialCourses";
import BridgeIndex from "@/components/formations/BridgeIndex";
import { activeProject } from "@/components/formations/courseLinks";
import Header from "@/components/layout/Header";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";

// L’adresse historique avec ?metier= reste utilisable, y compris avec une ancre.
// Sans destination explicite, le visiteur choisit le métier qu’il souhaite exercer.
export default function PasserelleVtcTaxi() {
  const { pathname, search } = useLocation();
  const project = activeProject(pathname, search);
  if (project?.kind === "bridge") return <BridgeFormation key={project.job} job={project.job} />;
  return <>
    <DynamicSEOHead pageUrl={indexPath} defaultTitle={indexSeo.title} defaultDescription={indexSeo.description}>
      <script type="application/ld+json">{JSON.stringify(bridgeIndexSchema())}</script>
    </DynamicSEOHead>
    <a className="vr-skip" href="#contenu">Aller au contenu</a>
    <Header />
    <BridgeIndex search={search} />
  </>;
}
