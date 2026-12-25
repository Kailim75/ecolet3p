import { useEffect, type ReactNode } from "react";
import { useLocation } from "react-router-dom";
import { Helmet } from "react-helmet-async";
import { PhoneCall } from "lucide-react";
import Frame, { Missing } from "./Frame";
import { pageInfo } from "./meta";
import { privatePage, publicDock } from "./dock";
import { bindPublic } from "./controls";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import { activeProject, withCampaign } from "@/components/formations/courseLinks";
import CallbackLink from "@/components/layout/CallbackLink";
import ContactLink from "@/components/preview52/ContactLink";
import "@/components/preview52/fonts.css";
import "@/components/formations/Renewal.css";
import "./public.css";

const preview = () => void import("sonner").then(({ toast }) => toast.info("Essai privé. Aucun appel ni message envoyé."));

export default function Page({ children }: { children?: ReactNode }) {
  const { pathname, search } = useLocation();
  const current = pathname.replace(/\/+$/, "");
  const path = pageInfo(current) ? current : "/404";
  const meta = pageInfo(path);
  const dock = publicDock(path);
  const project = activeProject(path, search);
  useEffect(() => {
    const node = document.querySelector<HTMLElement>(".public-site")!;
    return bindPublic(node, false);
  }, [path, search]);
  return <>
    {path !== "/404" && <DynamicSEOHead pageUrl={path} defaultTitle={meta.title} defaultDescription={meta.description} />}
    {privatePage(path) && <Helmet>
      <title>{meta.title}</title>
      <meta name="robots" content="noindex,nofollow" />
      {path === "/unsubscribe" && <meta name="referrer" content="no-referrer" />}
    </Helmet>}
    <Frame path={path} key={path} contact={<ContactLink channel="call" header project={project} onPreview={preview} />}
      callback={<CallbackLink className="vr-link" project={project}>Être rappelé</CallbackLink>}>
      {path === "/404" ? <Missing/> : children}
    </Frame>
    <nav className="vr-dock" aria-label="Actions rapides">
      <ContactLink channel="call" project={project} onPreview={preview} />
      <ContactLink channel="whatsapp" project={project} onPreview={preview} />
      <CallbackLink project={project} className="vr-cb"><PhoneCall size={19} aria-hidden />
        <span className="vr-long-callback">Être rappelé</span><span className="vr-short-callback">Rappel</span>
      </CallbackLink>
      <a className="vr-go" href={dock.target.startsWith("/") ? withCampaign(dock.target,search) : dock.target}>{dock.dockLabel}</a>
    </nav>
  </>;
}
