import type { ReactNode } from "react";
import "@/index.css";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import CallbackDialog from "@/components/layout/CallbackDialog";
import RenewalMessages from "@/components/layout/RenewalMessages";
import StepPreRegistrationForm from "@/components/formations/StepPreRegistrationForm";
import AlmaCheckout from "@/components/formations/AlmaCheckout";
import type { Project } from "@/components/preview52/types";
import type { PublicSession } from "@/lib/publicSessions";
import rates from "@/data/tarifs.json";
import { renewalInfo } from "@/data/renewals";
import { mobilityInfo } from "./mobilitySchedule";
import { almaOffers } from "@/lib/almaValidation";

export type Request = "callback" | "alert" | "quote" | "payment" | PublicSession;

// Les messages de confirmation (notamment Alma) survivent à la fermeture.
let messages: ReturnType<typeof createRoot> | undefined;
export function showDialog(project: Project, request: Request, trigger: HTMLElement, done: () => void) {
  const { job, kind } = project;
  const bridge = kind === "bridge";
  const mobility = kind === "mobility" && project.sector ? mobilityInfo(project.sector) : undefined;
  const { category, price, card } = bridge
    ? { category: "passerelle-" + job, price: rates.passerelle, card: job === "taxi" ? "Taxi" : job.toUpperCase() }
    : renewalInfo(job);
  if (kind === "mobility" && !mobility && request !== "callback") throw new Error("Choisissez la zone de mobilité");
  const offerId = mobility?.offerId ?? category;
  const amount = mobility?.price ?? price;
  const offer = almaOffers.find(o => o.id === offerId && o.amountCents === amount * 100);
  if (!offer && request === "payment") throw new Error("Tarif à confirmer");
  mountDialog(trigger, done, close => (
    request === "callback" ? <CallbackDialog trigger={trigger} project={project} onClose={close} /> :
      request === "payment" && offer ? <AlmaCheckout product={{ offerId, formationTitle: offer.title, price: amount }} count={4} onClose={close} /> :
        <StepPreRegistrationForm isOpen onClose={close} courseProject={project} category={mobility?.category ?? category} offerId={mobility?.offerId}
          formationTitle={mobility?.title ?? (bridge ? "Passerelle " + card : "Formation continue " + card)}
          service={request === "quote" && bridge ? { type: "quote", job, kind: "bridge" } : undefined}
          explicitOffer initialAlert={request === "alert"} initialSession={typeof request === "object" ? request : undefined} />
  ));
}

export function showSchoolDialog(visit: boolean, trigger: HTMLElement, done: () => void, project?: Project) {
  mountDialog(trigger, done, close => <CallbackDialog trigger={trigger} project={visit ? undefined : project} visit={visit} onClose={close} />);
}

export function showRentalDialog(project: Project | undefined, callback: boolean, trigger: HTMLElement, done: () => void) {
  if (callback) {
    mountDialog(trigger, done, close => <CallbackDialog trigger={trigger} project={project} onClose={close} />);
  } else if (project?.kind === "rental") {
    mountDialog(trigger, done, close => <StepPreRegistrationForm isOpen onClose={close} service={{ type: "rental", job: project.job }} />);
  } else throw new Error("Choisissez le véhicule");
}

export function mountDialog(trigger: HTMLElement, done: () => void, content: (close: () => void) => ReactNode) {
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
  root.render(<BrowserRouter>{content(close)}</BrowserRouter>);
}
