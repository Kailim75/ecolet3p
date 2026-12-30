import type { ReactNode } from "react";
import MobileHelp from "@/components/layout/MobileHelp";
import { MessageCircle, Phone, PhoneCall } from "lucide-react";
import CookieConsent from "@/components/CookieConsent";
import { courseHome } from "@/components/formations/courseLinks";
import type { Job, Project } from "@/components/preview52/types";

type Props = { project?: Project; dockLabel: string; rental?: Job; target?: string; amount?: ReactNode };

export default function ContactTemplates({ project, dockLabel, rental, amount, target = "#sessions" }: Props) {
  const callback = courseHome("", project) + "#rappel";
  const reminder = <a className="vr-link" href={callback} aria-haspopup="dialog">Être rappelé</a>;
  return <>
    <template id="course-consent"><CookieConsent template /></template>
    <template id="course-dock">
      <nav className="vr-dock" aria-label="Actions rapides">
        {amount}
        <MobileHelp grouped={target === "#sessions" && !rental}>
          <a href="tel:+33188750555" data-contact="call" aria-label="Appeler"><Phone size={20} aria-hidden />Appeler</a>
          <a data-contact="whatsapp" target="_blank" rel="noopener noreferrer" aria-label="WhatsApp"><MessageCircle size={20} aria-hidden />WhatsApp</a>
          <a className="vr-cb" href={callback} aria-haspopup="dialog"><PhoneCall size={19} aria-hidden />
            <span className="vr-long-callback">Être rappelé</span><span className="vr-short-callback">Rappel</span>
          </a>
        </MobileHelp>
        {rental ? <button className="vr-go" type="button" aria-haspopup="dialog" data-rental={rental}>Vérifier ma date</button>
          : <a href={target} rel={target.startsWith("https://") ? "noreferrer" : undefined} className="vr-go">{dockLabel}</a>}
      </nav>
    </template>
    <template id="course-reminder">{reminder}</template>
  </>;
}
