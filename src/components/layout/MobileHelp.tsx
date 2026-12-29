import { useEffect, useRef, type ReactNode } from "react";
import { ChevronUp } from "lucide-react";
import { bindMobileHelp } from "./mobileHelpEvents";

export default function MobileHelp({ children, grouped = true }: { children: ReactNode; grouped?: boolean }) {
  const panel = useRef<HTMLDetailsElement>(null);
  useEffect(() => {
    if (panel.current) return bindMobileHelp(panel.current);
  }, [grouped]);
  if (!grouped) return <>{children}</>;
  return <details className="mobile-help" ref={panel}>
    <summary>Besoin d’aide ? <ChevronUp size={16} aria-hidden /></summary>
    <div>{children}</div>
  </details>;
}
