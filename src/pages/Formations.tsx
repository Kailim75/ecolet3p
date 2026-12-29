import MobileHelp from "@/components/layout/MobileHelp";
import { useEffect, useLayoutEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { PhoneCall } from "lucide-react";
import Header from "@/components/layout/Header";
import CallbackLink from "@/components/layout/CallbackLink";
import ContactLink from "@/components/preview52/ContactLink";
import CatalogueContent from "@/components/catalogue/CatalogueContent";
import { bindCatalogue } from "@/components/catalogue/controls";
import { activeProject } from "@/components/formations/courseLinks";
import { catalogueSchema, catalogueSeo } from "@/data/catalogue";
import DynamicSEOHead, { useDynamicH1 } from "@/components/seo/DynamicSEOHead";
import "@/components/preview52/fonts.css";
import "@/components/formations/Renewal.css";
import "@/components/catalogue/Catalogue.css";

const preview = () => void import("sonner").then(({ toast }) => toast.info("Essai privé. Aucun appel ni message envoyé."));

export default function Formations() {
  const { search, hash } = useLocation();
  const navigation = useNavigationType();
  const title = useDynamicH1("/formations", catalogueSeo.h1);
  const project = activeProject("/formations", search);
  useEffect(() => bindCatalogue(search), [search]);
  useLayoutEffect(() => {
    if (!hash && navigation === "PUSH") window.scrollTo({ top: 0, behavior: "instant" });
    if (!hash) return;
    const target = document.getElementById(hash.slice(1));
    if (!target?.closest(".catalogue main")) return;
    const controller = new AbortController();
    const cancel = () => controller.abort();
    for (const type of ["pointerdown", "wheel", "keydown", "touchstart", "hashchange"])
      window.addEventListener(type, cancel, { signal: controller.signal, passive: true });
    void Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(() => {
      if (!controller.signal.aborted) target.scrollIntoView?.({ behavior: "instant" });
      cancel();
    }));
    return cancel;
  }, [navigation, hash, search]);

  return <>
    <DynamicSEOHead pageUrl="/formations" defaultTitle={catalogueSeo.title}
      defaultDescription={catalogueSeo.description} canonicalUrl="https://ecolet3p.fr/formations">
      <script type="application/ld+json">{JSON.stringify(catalogueSchema())}</script>
    </DynamicSEOHead>
    <a className="vr-skip" href="#contenu">Aller au contenu</a>
    <Header />
    <CatalogueContent title={title} search={search}
      contact={<ContactLink channel="call" header project={project} onPreview={preview} />}
      callback={<CallbackLink project={project} className="vr-link">Être rappelé</CallbackLink>} />
    <nav className="vr-dock" aria-label="Actions rapides">
      <MobileHelp>
        <ContactLink channel="call" project={project} onPreview={preview} />
        <ContactLink channel="whatsapp" project={project} onPreview={preview} />
        <CallbackLink project={project} className="vr-cb"><PhoneCall size={19} aria-hidden />
          <span className="vr-long-callback">Être rappelé</span><span className="vr-short-callback">Rappel</span>
        </CallbackLink>
      </MobileHelp>
      <a className="vr-go" href="#sessions">Les dates</a>
    </nav>
  </>;
}
