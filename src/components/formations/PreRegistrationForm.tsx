import StepPreRegistrationForm from "./StepPreRegistrationForm";

type Props = {
  isOpen: boolean;
  onClose: () => void;
  formationTitle: string;
  formationDuration: string;
  offerId?: string;
};

// Les packs et les prestations sans calendrier gardent leur libellé complet.
export default function PreRegistrationForm({ formationTitle, formationDuration, ...props }: Props) {
  return (
    <StepPreRegistrationForm
      {...props}
      formationTitle={formationTitle}
      formationSummary={formationDuration}
    />
  );
}
