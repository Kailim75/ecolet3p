import { useLocation } from "react-router-dom";
import { toast } from "sonner";
import ContactLink from "@/components/preview52/ContactLink";
import CallbackLink from "./CallbackLink";
import { activeProject } from "@/components/formations/courseLinks";
import { useIsMobile } from "@/hooks/use-mobile";
import { useState, useEffect } from "react";

const MobileStickyBar = () => {
  const isMobile = useIsMobile();
  const { pathname, search } = useLocation();
  const [isFooterVisible, setIsFooterVisible] = useState(false);

  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsFooterVisible(entry.isIntersecting),
      { threshold: 0 }
    );
    observer.observe(footer);
    return () => observer.disconnect();
  }, []);

  if (!isMobile || isFooterVisible) return null;

  // Même barre sur toutes les pages : appel, WhatsApp et rappel avec le projet en cours.
  const project = activeProject(pathname, search);
  const preview = () => toast.info("Aperçu de l’école. Aucun appel ni message ne sera envoyé.");
  return (
    <nav
      aria-label="Barre d'actions mobile"
      className="fixed inset-x-0 bottom-0 z-50 grid grid-cols-[1fr_1fr_1.65fr] items-center bg-[#103628] text-white px-2 pt-1.5 text-sm font-bold"
      style={{ paddingBottom: "max(6px, env(safe-area-inset-bottom))" }}
    >
      <div className="[&>*]:flex [&>*]:min-h-12 [&>*]:w-full [&>*]:flex-col [&>*]:items-center [&>*]:justify-center [&>*]:gap-1">
        <ContactLink channel="call" onPreview={preview} />
      </div>
      <div className="[&>*]:flex [&>*]:min-h-12 [&>*]:w-full [&>*]:flex-col [&>*]:items-center [&>*]:justify-center [&>*]:gap-1">
        <ContactLink channel="whatsapp" project={project} onPreview={preview} />
      </div>
      <CallbackLink
        className="inline-flex min-h-12 items-center justify-center rounded-lg border border-white/60 px-2 text-white hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
        project={project}
      >
        Être rappelé
      </CallbackLink>
    </nav>
  );
};

export default MobileStickyBar;
