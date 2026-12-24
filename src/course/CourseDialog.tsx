import "@/index.css";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import CallbackDialog from "@/components/layout/CallbackDialog";
import RenewalMessages from "@/components/layout/RenewalMessages";
import StepPreRegistrationForm from "@/components/formations/StepPreRegistrationForm";
import AlmaCheckout from "@/components/formations/AlmaCheckout";
import type { Job } from "@/components/preview52/types";
import type { PublicSession } from "@/lib/publicSessions";
import { renewalInfo } from "@/data/renewals";
import { almaOffers } from "@/lib/almaValidation";

export type Request = "callback" | "alert" | "payment" | PublicSession;

// Les messages de confirmation (notamment Alma) survivent à la fermeture.
let messages: ReturnType<typeof createRoot> | undefined;
export function showDialog(job: Job, request: Request, trigger: HTMLElement, done: () => void) {
  const { category, price, card } = renewalInfo(job);
  const offer = almaOffers.find(o => o.id === category && o.amountCents === price * 100);
  if (!offer && request === "payment") throw new Error("Tarif à confirmer");
  if (!messages) {
    messages = createRoot(document.body.appendChild(document.createElement("div")));
    messages.render(<RenewalMessages />);
  }
  const host = document.createElement("div");
  document.body.append(host);
  const root = createRoot(host);
  const close = () => {
    root.unmount();
    host.remove();
    done();
    if (trigger.isConnected) trigger.focus({ preventScroll: true });
    else document.getElementById("sessions")?.focus({ preventScroll: true });
  };
  root.render(<BrowserRouter>
    {request === "callback" ? <CallbackDialog trigger={trigger} project={{ kind: "renew", job }} onClose={close} /> :
      request === "payment" && offer ? <AlmaCheckout product={{ offerId: category, formationTitle: offer.title, price }} count={4} onClose={close} /> :
        <StepPreRegistrationForm isOpen onClose={close} category={category} formationTitle={`Formation continue ${card}`}
          quickRenewal initialAlert={request === "alert"} initialSession={typeof request === "object" ? request : undefined} />}
  </BrowserRouter>);
}
