import { useEffect, useLayoutEffect, useState } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import { PhoneCall } from "lucide-react";
import Header from "@/components/layout/Header";
import CallbackLink from "@/components/layout/CallbackLink";
import ContactLink from "@/components/preview52/ContactLink";
import OnlineContent from "@/components/online/OnlineContent";
import { bindOnline } from "@/components/online/onlineControls";
import campus from "@/data/t3pCampus.json";
import { activeProject } from "@/components/formations/courseLinks";
import { onlineSchema, onlinePath, onlineSeo } from "@/data/online";
import DynamicSEOHead, { useDynamicH1 } from "@/components/seo/DynamicSEOHead";
import "@/components/preview52/fonts.css";
import "@/components/formations/Renewal.css";
import "@/components/formations/InitialFormation.css";
import "@/components/online/Online.css";

const preview = () => void import("sonner").then(({ toast }) => toast.info("Essai privé. Aucun appel ni message envoyé."));

export default function PreparationExamenEnLigne() {
  const { search, hash } = useLocation();
  const navigation = useNavigationType();
  // En venant du catalogue, ne pas conserver le défilement du tableau.
  // Laisser le navigateur gérer le bouton Retour et les liens vers une section.
  useLayoutEffect(() => {
    if (navigation === "PUSH" && !hash) window.scrollTo({ top: 0, behavior: "instant" });
  }, [navigation, hash, search]);
  const title = useDynamicH1("/preparation-examen-en-ligne", onlineSeo.h1);
  const project = activeProject(onlinePath, search);
  const [inView, setInView] = useState(false);
  useEffect(() => bindOnline(search, setInView), [search]);
  useEffect(() => {
    if (!/^#(contenu|essai|exemple|tarifs|devis|programme|revisions|inscription|questions|acces)$/.test(hash)) return;
    const controller = new AbortController();
    const cancel = () => controller.abort();
    for (const type of ["pointerdown", "wheel", "keydown", "touchstart", "hashchange"])
      window.addEventListener(type, cancel, { signal: controller.signal, passive: true });
    void Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(() => {
      if (!controller.signal.aborted) document.getElementById(hash.slice(1))?.scrollIntoView?.({ behavior: "instant" });
      cancel();
    }));
    return cancel;
  }, [hash, search]);

  return <>
    <DynamicSEOHead pageUrl="/preparation-examen-en-ligne" defaultTitle={onlineSeo.title}
      defaultDescription={onlineSeo.description} canonicalUrl="https://ecolet3p.fr/preparation-examen-en-ligne">
      <script type="application/ld+json">{JSON.stringify(onlineSchema())}</script>
    </DynamicSEOHead>
    <a className="vr-skip" href="#contenu">Aller au contenu</a>
    <Header />
    <OnlineContent title={title} search={search}
      contact={<ContactLink channel="call" header project={project} onPreview={preview} />}
      callback={<CallbackLink project={project} className="vr-link">Être rappelé</CallbackLink>} />
    <nav className={inView ? "vr-dock vr-inview" : "vr-dock"} aria-label="Actions rapides">
      <ContactLink channel="call" project={project} onPreview={preview} />
      <ContactLink channel="whatsapp" project={project} onPreview={preview} />
      <CallbackLink project={project} className="vr-cb"><PhoneCall size={19} aria-hidden />
        <span className="vr-long-callback">Être rappelé</span><span className="vr-short-callback">Rappel</span>
      </CallbackLink>
      <a className="vr-go" href={campus.urlEssai} rel="noreferrer">Essai gratuit</a>
    </nav>
  </>;
}
