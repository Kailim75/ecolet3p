import type { CatalogueAction } from "./controls";
import { catalogueOffers } from "@/data/catalogue";
import { publicTitle } from "@/lib/publicSessions";
import { sessionProject } from "@/components/preview52/schedule";
import { almaOffers } from "@/lib/almaValidation";
import { catalogueOffer } from "../formations/catalogueOffer";
import { courseLabel } from "../formations/courseLinks";
import { mountDialog, showSchoolDialog } from "@/course/CourseDialog";
import AlmaCheckout from "../formations/AlmaCheckout";
import StepPreRegistrationForm from "../formations/StepPreRegistrationForm";

export function showCatalogueDialog(action: CatalogueAction, trigger: HTMLElement, done: () => void) {
  if (action.type === "callback") {
    const project = action.row ? sessionProject(action.row) : catalogueOffer({ offerId: action.id }).project;
    return showSchoolDialog(false, trigger, done, project);
  }
  if (action.type === "place") {
    const { row } = action;
    const project = sessionProject(row);
    const sector = project?.kind === "mobility" && project.sector;
    return mountDialog(trigger, done, close =>
      <StepPreRegistrationForm isOpen onClose={close} explicitOffer courseProject={project}
        offerId={sector ? "mobilite-" + sector : undefined}
        category={row.formations.category} formationTitle={courseLabel(publicTitle(row))}
        initialSessionId={row.id} initialSession={row} />);
  }
  const offer = catalogueOffers.find(f => f.id === action.id);
  if (!offer) throw new Error("Formation introuvable");
  if (action.type === "payment") {
    const product = almaOffers.find(f => f.id === offer.id && f.amountCents === offer.price * 100);
    if (!product) throw new Error("Tarif à confirmer");
    return mountDialog(trigger, done, close =>
      <AlmaCheckout product={{ offerId: product.id, formationTitle: product.title, price: offer.price }}
        count={4} onClose={close} />);
  }
  const label = courseLabel(offer.title) + (offer.format ? offer.format === "journee" ? " · Journée" : " · Soirée" : "");
  return mountDialog(trigger, done, close =>
    <StepPreRegistrationForm isOpen onClose={close} explicitOffer offerId={offer.id} formationTitle={label} />);
}
