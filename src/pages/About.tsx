import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { ArrowRight, PhoneCall } from "lucide-react";
import Header from "@/components/layout/Header";
import CallbackLink from "@/components/layout/CallbackLink";
import ContactLink from "@/components/preview52/ContactLink";
import SchoolContent from "@/components/school/SchoolContent";
import { installGallery } from "@/components/school/gallery";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import { schoolSchema } from "@/data/school";
import pages from "@/data/seoPages.json";
import "@/components/preview52/fonts.css";
import "@/components/formations/Renewal.css";
import "@/components/formations/InitialFormation.css";
import "@/components/school/School.css";

const preview = () => void import("sonner").then(({ toast }) => toast.info("Essai privé. Aucun appel ni message envoyé."));

export default function About() {
  const { search, hash } = useLocation();
  const path = "/a-propos";
  const seo = pages[path];
  useEffect(installGallery, []);
  // Le lien de campagne peut arriver avant les polices en navigation interne.
  // Une fois leur taille connue, ajuster la position sauf si le visiteur a bougé.
  useEffect(() => {
    if (!/^#(visite|photos|acces|equipe|agrements|avis|formations|contenu)$/.test(hash)) return;
    const controller = new AbortController();
    const cancel = () => controller.abort();
    for (const type of ["pointerdown", "wheel", "keydown", "touchstart", "hashchange"])
      window.addEventListener(type, cancel, { signal: controller.signal, passive: true });
    void Promise.resolve(document.fonts?.ready).then(() => requestAnimationFrame(() => {
      if (!controller.signal.aborted) document.getElementById(hash.slice(1))?.scrollIntoView({ behavior: "instant" });
      cancel();
    }));
    return cancel;
  }, [hash]);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const target = document.querySelector("#visite [data-visit]");
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.99),
      { rootMargin: "-78px 0px -70px", threshold: [0, 0.99, 1] });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  return <>
    <DynamicSEOHead pageUrl={path} defaultTitle={seo.title} defaultDescription={seo.description} canonicalUrl={"https://ecolet3p.fr" + path}>
      <script type="application/ld+json">{JSON.stringify(schoolSchema())}</script>
    </DynamicSEOHead>
    <a className="vr-skip" href="#contenu">Aller au contenu</a>
    <Header />
    <SchoolContent search={search}
      visit={<CallbackLink visit className="vr-go">Planifier ma visite <ArrowRight size={18} aria-hidden /></CallbackLink>}
      contact={<ContactLink channel="call" header onPreview={preview} />}
      callBack={<CallbackLink className="vr-link">Être rappelé</CallbackLink>} />
    <nav className={inView ? "vr-dock vr-inview" : "vr-dock"} aria-label="Actions rapides">
      <ContactLink channel="call" onPreview={preview} />
      <ContactLink channel="whatsapp" onPreview={preview} />
      <CallbackLink className="vr-cb"><PhoneCall size={19} aria-hidden />
        <span className="vr-long-callback">Être rappelé</span><span className="vr-short-callback">Rappel</span>
      </CallbackLink>
      <CallbackLink visit className="vr-go">Visiter l’école</CallbackLink>
    </nav>
  </>;
}
