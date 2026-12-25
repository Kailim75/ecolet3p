import { useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import { PhoneCall } from "lucide-react";
import Header from "@/components/layout/Header";
import CallbackLink from "@/components/layout/CallbackLink";
import ContactLink from "@/components/preview52/ContactLink";
import ContactContent from "@/components/contact/ContactContent";
import ContactForm from "@/components/contact/ContactForm";
import { saveContact } from "@/components/contact/saveContact";
import { activeProject } from "@/components/formations/courseLinks";
import { contactSchema } from "@/data/contact";
import DynamicSEOHead, { useDynamicH1 } from "@/components/seo/DynamicSEOHead";
import pages from "@/data/seoPages.json";
import { useToast } from "@/hooks/use-toast";
import "@/components/preview52/fonts.css";
import "@/components/formations/Renewal.css";
import "@/components/formations/InitialFormation.css";
import "@/components/contact/Contact.css";

const preview = () => void import("sonner").then(({ toast }) => toast.info("Essai privé. Aucun appel ni message envoyé."));

export default function Contact() {
  const { search, hash } = useLocation();
  const { toast } = useToast();
  const path = "/contact";
  const seo = pages[path];
  const title = useDynamicH1("/contact", seo.h1);
  const project = activeProject(path, search);
  const [writing, setWriting] = useState(false);
  useEffect(() => {
    const target = document.querySelector("#formulaire");
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setWriting(entry.isIntersecting),
      { rootMargin: "-100px 0px -160px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!/^#(formulaire|acces|joindre|contenu)$/.test(hash)) return;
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
    <DynamicSEOHead pageUrl={path} defaultTitle={seo.title} defaultDescription={seo.description} canonicalUrl="https://ecolet3p.fr/contact">
      <script type="application/ld+json">{JSON.stringify(contactSchema())}</script>
    </DynamicSEOHead>
    <a className="vr-skip" href="#contenu">Aller au contenu</a>
    <Header />
    <ContactContent title={title} search={search}
      telephone={<ContactLink channel="call" header project={project} onPreview={preview} />}
      whatsapp={<ContactLink channel="whatsapp" project={project} onPreview={preview} />}
      visit={<CallbackLink visit className="vr-link">Visiter l’école</CallbackLink>}
      callback={<CallbackLink project={project} className="vr-link">Être rappelé</CallbackLink>}
      form={<ContactForm key={search} search={search} save={saveContact}
        onError={description => toast({ title: "Demande non confirmée", description, variant: "destructive" })} />} />
    <nav className={writing ? "vr-dock vr-inview" : "vr-dock"} aria-label="Actions rapides">
      <ContactLink channel="call" project={project} onPreview={preview} />
      <ContactLink channel="whatsapp" project={project} onPreview={preview} />
      <CallbackLink project={project} className="vr-cb"><PhoneCall size={19} aria-hidden />
        <span className="vr-long-callback">Être rappelé</span><span className="vr-short-callback">Rappel</span>
      </CallbackLink>
      <a className="vr-go" href="#formulaire">Écrire</a>
    </nav>
  </>;
}
