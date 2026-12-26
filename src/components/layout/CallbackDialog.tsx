import * as Dialog from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import InquiryForm, { inquiryTitles, leadMode, trackInquiryOpen } from "@/components/preview52/InquiryForm";
import type { Project } from "@/components/preview52/types";
import "@/components/preview52/Storefront.css";

type Props = { visit?: boolean; project?: Project; trigger: HTMLElement; onClose: () => void };

export default function CallbackDialog({ visit, project, trigger, onClose }: Props) {
  const heading = useRef<HTMLHeadingElement>(null);
  const [request] = useState(() => visit ? { type: "visit" as const } : { type: "callback" as const, project });
  const mode = leadMode();

  useEffect(() => { trackInquiryOpen(request); }, [request]);

  return (
    <Dialog.Root open onOpenChange={(open) => { if (!open) onClose(); }}>
      <Dialog.Portal>
        <Dialog.Overlay className="v52-overlay" />
        <Dialog.Content
          className="v52-dialog"
          onOpenAutoFocus={(event) => {
            event.preventDefault();
            heading.current?.focus({ preventScroll: true });
          }}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            trigger.focus({ preventScroll: true });
          }}
        >
          <header>
            <Dialog.Description>
              {mode === "simulate" ? "Aperçu privé · Sans envoi"
                : mode === "test" ? "Essai · Coordonnées fictives uniquement"
                : "École T3P · Montrouge"}
            </Dialog.Description>
            <Dialog.Close aria-label="Fermer la fenêtre"><X /></Dialog.Close>
          </header>
          <div className="v52-scroll">
            <Dialog.Title ref={heading} tabIndex={-1}>{inquiryTitles[request.type]}</Dialog.Title>
            <InquiryForm request={request} onDone={onClose} onChangeChoice={onClose} onRefresh={onClose} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
