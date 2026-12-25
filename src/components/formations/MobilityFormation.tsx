import { Navigate, useLocation } from "react-router-dom";
import Header from "@/components/layout/Header";
import CallbackLink from "@/components/layout/CallbackLink";
import ContactLink from "@/components/preview52/ContactLink";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import pages from "@/data/seoPages.json";
import { mobilitySchema } from "@/data/mobility";
import { activeProject, legacyMobilityLink } from "./courseLinks";
import MobilityContent from "./MobilityContent";
import ContinueFormationTemplate from "./ContinueFormationTemplate";
import "./InitialFormation.css";

export default function MobilityFormation() {
  const { pathname, search, hash } = useLocation();
  const project = activeProject(pathname, search);
  const redirect = legacyMobilityLink(pathname, search, hash);
  if (redirect) return <Navigate replace to={redirect} />;
  if (project?.sector) return <ContinueFormationTemplate key={project.sector} job="taxi" sector={project.sector} />;
  const path = "/formations/mobilite";
  const seo = pages[path];
  return <>
    <DynamicSEOHead pageUrl={path} defaultTitle={seo.title} defaultDescription={seo.description}>
      <script type="application/ld+json">{JSON.stringify(mobilitySchema())}</script>
    </DynamicSEOHead>
    <a className="vr-skip" href="#contenu">Aller au contenu</a>
    <Header />
    <MobilityContent search={search}
      contact={<ContactLink channel="call" header project={project} onPreview={() => void import("sonner").then(({ toast }) => toast.info("Essai privé. Aucun appel envoyé."))} />}
      callBack={<CallbackLink className="vr-link" project={project}>Être rappelé</CallbackLink>} />
  </>;
}
