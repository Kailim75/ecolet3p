import { useState } from "react";
import tarifs from "@/data/tarifs.json";
import { eveningHours, eveningProgramme } from "@/data/eveningProgramme";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { courseHome } from "@/components/formations/courseLinks";
import { Choice, Hero, Questions } from "@/publicSite/Shared";
import { useDynamicH1 } from "@/components/seo/DynamicSEOHead";

const installment = (tarifs.initiale / 4).toFixed(2).replace(".", ",") + " €";
const jobs = [["vtc", "VTC"], ["taxi", "Taxi"], ["vmdtr", "Moto-taxi"]] as const;

// Dates fixées par le contrat et Alma. La simulation ne déclenche aucun paiement.
export function AlmaSimulationModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onOpenChange={value => { if (!value) onClose(); }}>
      <DialogContent className="z-[130] w-[calc(100%_-_2rem)] max-w-md max-h-[90dvh] overflow-y-auto rounded-2xl p-4 sm:p-6">
        <DialogHeader className="pr-4 text-left">
          <DialogTitle className="text-forest">Simulation en 4 fois avec Alma</DialogTitle>
          <DialogDescription>Formation du soir · {tarifs.initiale} € au total</DialogDescription>
        </DialogHeader>
        <ol className="grid grid-cols-2 gap-2">
          {[1, 2, 3, 4].map(number => (
            <li key={number} className="rounded-xl border border-primary/10 bg-primary/5 py-3 px-1 text-center">
              <span className="block text-xs text-muted-foreground">Échéance {number}</span>
              <strong className="block text-base text-primary tabular-nums whitespace-nowrap">{installment}</strong>
            </li>
          ))}
        </ol>
        <p className="text-sm text-foreground">
          Cette simulation ne déclenche aucun paiement. Sous réserve d’acceptation, Alma vous indique les dates avant validation.
        </p>
        <Button type="button" onClick={onClose} className="w-full btn-cta-orange">Fermer la simulation</Button>
      </DialogContent>
    </Dialog>
  );
}


export default function FormuleSoiree() {
  const title = useDynamicH1("/formations/formule-soiree", "Formation du soir");
  const [open, setOpen] = useState(false);
  return <>
    <Hero title={title} eyebrow="Première carte · Cours du soir"
      intro="10 soirées sur 2 semaines à Montrouge, du lundi au vendredi de 18 h à 21 h 30."
      actions={[{ href: "#programme", label: "Voir le programme" }, { href: "/contact#formulaire", label: "Demander un devis" }]}
      aside={<div id="dates-du-soir"><Choice label="Les dates du soir" items={jobs.map(([job, label]) =>
        [label, courseHome("", { job, kind:"initial", format:"night" }) + "#planning", tarifs.initiale + " €"])} /></div>} />
    <section className="ps-section ps-split" id="programme">
      <div><p className="vr-eyebrow">Programme</p><h2>Préparer votre première carte le soir</h2>
      <p>Le parcours de {eveningHours} h comprend {eveningProgramme}.</p>
      <a className="ps-link" href="/guide-formation">Lire le guide des épreuves</a></div>
      <ol className="ps-steps"><li><h3>Formation théorique incluse</h3>
        <p>Les cinq matières communes et les deux modules de votre métier. Entraînez-vous avec les quiz T3P Campus entre les cours.</p></li>
        <li><h3>Après les cours, les épreuves sur convocation</h3>
        <p>Les frais du premier examen sont compris. Conduite et véhicule d’examen inclus.</p></li>
      </ol>
    </section>
    <section className="ps-section ps-split" id="tarifs">
      <h2>{tarifs.initiale} € en salle</h2>
      <div><p>Avec Alma, 4 mensualités de {installment} sans frais, sous réserve d’acceptation.</p>
        <button className="ps-link" data-simulate="" type="button" aria-haspopup="dialog" onClick={()=>setOpen(true)}>Voir la simulation</button>
        {open && <AlmaSimulationModal open onClose={() => setOpen(false)} />}
      </div>
    </section>
    <Questions items={[
      ["Puis-je passer en journée ?", "Contactez l’école pour vérifier les disponibilités avant tout changement."],
      ["Que faire si je rate l’examen ?", "Après un premier échec à l’écrit, le retour en cours est inclus. Après un échec en conduite, le véhicule est fourni pour le deuxième passage. Les nouveaux frais CMA restent à votre charge."],
    ]} />
  </>;
}
