import { useEffect, useState } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { PhoneCall } from "lucide-react";
import Header from "@/components/layout/Header";
import CallbackLink from "@/components/layout/CallbackLink";
import ContactLink from "@/components/preview52/ContactLink";
import StepPreRegistrationForm from "@/components/formations/StepPreRegistrationForm";
import RentalContent from "@/components/formations/RentalContent";
import DynamicSEOHead from "@/components/seo/DynamicSEOHead";
import { activeProject, legacyRentalLink } from "@/components/formations/courseLinks";
import type { Job } from "@/components/preview52/types";
import { rentalPath, rentalSchema } from "@/data/rentals";
import pages from "@/data/seoPages.json";
import "@/components/preview52/fonts.css";
import "@/components/formations/Renewal.css";
import "@/components/formations/InitialFormation.css";
import "@/components/formations/Rental.css";

const preview = () => void import("sonner").then(({ toast }) => toast.info("Essai privé. Aucun appel ni message envoyé."));

export default function LocationVehiculeExamen() {
  const { pathname, search, hash } = useLocation();
  const redirect = legacyRentalLink(pathname, search, hash);
  if (redirect) return <Navigate replace to={redirect} />;
  return <RentalPage key={pathname} />;
}

function RentalPage() {
  const { pathname, search, hash } = useLocation();
  const project = activeProject(pathname, "");
  const job = project?.kind === "rental" ? project.job : undefined;
  const path = rentalPath(job);
  const seo = pages[path];
  // Le lien de campagne peut arriver avant les polices en navigation interne.
  // Une fois leur taille connue, ajuster la position sauf si le visiteur a bougé.
  useEffect(() => {
    if (!/^#(sessions|tarifs|programme|acces|questions|vehicules|eleves)$/.test(hash)) return;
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
  const [dialog, request] = useState<Job>();
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const target = document.querySelector(job ? "#sessions [data-rental]" : "#vehicules");
    if (!target || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setInView(entry.intersectionRatio >= 0.99),
      { rootMargin: "-78px 0px -70px", threshold: [0, 0.99, 1] });
    observer.observe(target);
    return () => observer.disconnect();
  }, [job]);
  return <>
    <DynamicSEOHead pageUrl={path} defaultTitle={seo.title} defaultDescription={seo.description} canonicalUrl={"https://ecolet3p.fr" + path}>
      <script type="application/ld+json">{JSON.stringify(rentalSchema(job))}</script>
    </DynamicSEOHead>
    <a className="vr-skip" href="#contenu">Aller au contenu</a>
    <Header />
    <RentalContent job={job} search={search} onRequest={request}
      contact={<ContactLink channel="call" header project={project} onPreview={preview} />}
      callBack={<CallbackLink className="vr-link" project={project}>Être rappelé</CallbackLink>} />
    <nav className={inView ? "vr-dock vr-inview" : "vr-dock"} aria-label="Actions rapides">
      <ContactLink channel="call" project={project} onPreview={preview} />
      <ContactLink channel="whatsapp" project={project} onPreview={preview} />
      <CallbackLink className="vr-cb" project={project}><PhoneCall size={19} aria-hidden />
        <span className="vr-long-callback">Être rappelé</span><span className="vr-short-callback">Rappel</span>
      </CallbackLink>
      {job ? <button className="vr-go" type="button" aria-haspopup="dialog" onClick={() => request(job)}>Vérifier ma date</button>
        : <a className="vr-go" href="#vehicules">Choisir</a>}
    </nav>
    {dialog && <StepPreRegistrationForm isOpen service={{ type: "rental", job: dialog }} onClose={() => request(undefined)} />}
  </>;
}
