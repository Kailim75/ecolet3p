import { MessageCircle, Phone } from "lucide-react";
import { message } from "./contactMessage";
import { analytics } from "@/lib/analytics";
import type { Project, Selection } from "./types";
import { siteLeadMode as leadMode } from "@/lib/sitePreview";

type Props = {
  channel: "call" | "whatsapp";
  onPreview: () => void;
  project?: Project;
  selected?: Selection;
  header?: boolean;
};

export default function ContactLink({ channel, onPreview, project, selected, header }: Props) {
  const call = channel === "call";
  const label = header ? "Appeler l’école au 01 88 75 05 55" : call ? "Appeler" : "WhatsApp";
  const content = <>
    {call ? <Phone size={20} aria-hidden /> : <MessageCircle size={20} aria-hidden />}
    {header ? <span>01 88 75 05 55</span> : label}
  </>;
  if (leadMode() !== "live") {
    return <button aria-label={label} onClick={onPreview}>{content}</button>;
  }
  // Aucun champ libre du formulaire et aucun identifiant dans le message.
  // L'utilisateur choisit d'envoyer ou non le texte proposé dans WhatsApp.
  const href = call ? "tel:+33188750555" : "https://wa.me/33783787663?text=" + encodeURIComponent(message(project, selected));
  return (
    <a className="v6-contact" href={href} aria-label={label} target={call ? undefined : "_blank"}
      rel={call ? undefined : "noopener noreferrer"}
      onClick={() => {
        try {
          if (call) analytics.trackPhoneClick();
          else analytics.trackCTAClick("Ouvrir WhatsApp", "V6");
        } catch { /* Le lien reste utilisable même sans mesure d'audience. */ }
      }}>
      {content}
    </a>
  );
}
