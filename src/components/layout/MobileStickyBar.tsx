import { Link, useLocation } from "react-router-dom";
import { toast } from "sonner";
import ContactLink from "@/components/preview52/ContactLink";
import { commercialPage, courseHome } from "@/components/formations/courseLinks";
import { Phone, ArrowRight, MessageCircle } from "lucide-react";
import { useIsMobile } from "@/hooks/use-mobile";
import { useState, useEffect, lazy, Suspense } from "react";
import { analytics } from "@/lib/analytics";

const RdvChoiceModal = lazy(() => import("./RdvChoiceModal"));

const WHATSAPP_URL = "https://wa.me/33783787663?text=Bonjour%2C%20je%20souhaite%20des%20informations%20sur%20vos%20formations%20T3P.";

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

  const [isRdvOpen, setIsRdvOpen] = useState(false);

  if (!isMobile || isFooterVisible) return null;

  const page = commercialPage(pathname, search);
  if (page) {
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
          <ContactLink channel="whatsapp" project={page.project} onPreview={preview} />
        </div>
        <Link
          className="inline-flex min-h-12 items-center justify-center rounded-lg bg-[#e7c173] px-2 text-[#103628]"
          to={courseHome(search, page.project) + "#rappel"}
        >
          Être rappelé
        </Link>
      </nav>
    );
  }

  return (
    <>
    <div
      className="fixed bottom-0 left-0 right-0 lg:hidden flex items-center gap-2 px-3"
      style={{
        zIndex: 50,
        height: 64,
        backgroundColor: "#1B4332",
        paddingBottom: "env(safe-area-inset-bottom, 0px)",
      }}
      role="navigation"
      aria-label="Barre d'actions mobile"
    >
      {/* Phone */}
      <a
        href="tel:+33188750555"
        onClick={() => analytics.trackPhoneClick()}
        className="flex flex-col items-center justify-center rounded-xl shrink-0"
        style={{
          width: 52,
          height: 44,
          backgroundColor: "rgba(255,255,255,0.15)",
          color: "#FFFFFF",
        }}
        aria-label="Appeler le 01 88 75 05 55"
      >
        <Phone className="w-5 h-5" />
        <span className="text-[9px] mt-0.5 font-medium">Appeler</span>
      </a>

      {/* WhatsApp */}
      <a
        href={WHATSAPP_URL}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => analytics.trackCTAClick('whatsapp', 'mobile-sticky-bar')}
        className="flex flex-col items-center justify-center rounded-xl shrink-0"
        style={{
          width: 52,
          height: 44,
          backgroundColor: "rgba(37,211,102,0.2)",
          color: "#25D366",
        }}
        aria-label="Contacter via WhatsApp"
      >
        <MessageCircle className="w-5 h-5" />
        <span className="text-[9px] mt-0.5 font-medium text-white">WhatsApp</span>
      </a>

      {/* CTA */}
      <button
        onClick={() => { analytics.trackAppointmentStart(); setIsRdvOpen(true); }}
        className="btn-cta-orange flex-1 gap-2 rounded-xl px-4 py-0 text-sm shadow-lg"
        style={{
          height: 44,
        }}
        aria-label="Prendre rendez-vous"
      >
        Prendre RDV <ArrowRight className="w-4 h-4" />
      </button>
    </div>

    {isRdvOpen && (
      <Suspense fallback={null}>
        <RdvChoiceModal isOpen={isRdvOpen} onClose={() => setIsRdvOpen(false)} />
      </Suspense>
    )}
    </>
  );
};

export default MobileStickyBar;
