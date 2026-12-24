import programmes from "@/data/programmesInitiaux.json";
import { motion } from "framer-motion";
import CourseDetails from "./CourseDetails";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { FileText, AlertTriangle, CheckCircle, Clock, Award } from "lucide-react";

type Profession = "taxi" | "vtc" | "vmdtr";

interface ExamProgramSectionProps {
  profession: Profession;
  compact: boolean;
}

const troncCommun = [
  { code: "A", label: "Réglementation T3P et prévention des discriminations et des violences sexuelles et sexistes", composition: "10 QCM + 5 QRC", duree: "0h45", eliminatoire: "6/20", coef: 3 },
  { code: "B", label: "Gestion", composition: "16 QCM + 2 QRC", duree: "0h45", eliminatoire: "6/20", coef: 2 },
  { code: "C", label: "Sécurité routière", composition: "20 QCM", duree: "0h30", eliminatoire: "6/20", coef: 3 },
  { code: "D", label: "Français", composition: "7 QCM + 3 QRC", duree: "0h30", eliminatoire: "6/20", coef: 2 },
  { code: "E", label: "Anglais", composition: "20 QCM", duree: "0h30", eliminatoire: "4/20", coef: 1 },
];

const epreuvesSpecifiques: Record<Profession, { label: string; source?: string; items: typeof troncCommun }> = {
  taxi: {
    label: "Épreuves spécifiques Taxi",
    source: programmes.taxi.source,
    items: [
      { code: "F(T)", label: "Connaissance du territoire et réglementation locale", composition: "6 QCM + 2 QRC", duree: "0h20", eliminatoire: "6/20", coef: 3 },
      { code: "G(T)", label: "Réglementation nationale du taxi et gestion propre à cette activité", composition: "12 QCM + 4 QRC", duree: "0h30", eliminatoire: "6/20", coef: 3 },
    ],
  },
  vtc: {
    label: "Épreuves spécifiques VTC",
    items: [
      { code: "F(V)", label: "Développement commercial", composition: "12 QCM + 4 QRC", duree: "0h30", eliminatoire: "6/20", coef: 3 },
      { code: "G(V)", label: "Réglementation nationale spécifique de l'activité de VTC", composition: "6 QCM + 2 QRC", duree: "0h20", eliminatoire: "6/20", coef: 3 },
    ],
  },
  vmdtr: {
    label: "Épreuves spécifiques VMDTR",
    source: programmes.vmdtr.source,
    items: [
      { code: "F(M)", label: "Sécurité routière à moto et réglementation de l’activité VMDTR", composition: "12 QCM + 4 QRC", duree: "0h30", eliminatoire: "6/20", coef: 3 },
      { code: "G(M)", label: "Prise en charge du passager et développement commercial", composition: "6 QCM + 2 QRC", duree: "0h20", eliminatoire: "6/20", coef: 3 },
    ],
  },
};

const epreuvePratique: Record<Profession, { critere: string; points: string }[]> = {
  taxi: [
    { critere: "Préparation et réalisation du parcours", points: "2 pts" },
    { critere: "Sécurité et souplesse de la conduite, respect du code de la route", points: "10 pts" },
    { critere: "Qualité de la prise en charge et de la relation client ; capacité à apporter des informations touristiques", points: "5 pts" },
    { critere: "Facturation et utilisation des équipements spéciaux", points: "3 pts" },
  ],
  vtc: [
    { critere: "Préparation et réalisation du parcours", points: "3 pts" },
    { critere: "Sécurité et souplesse de la conduite, respect du code de la route", points: "10 pts" },
    { critere: "Qualité de la prise en charge et de la relation client ; capacité à apporter des informations touristiques", points: "5 pts" },
    { critere: "Facturation", points: "2 pts" },
  ],
  vmdtr: [
    { critere: "Préparation et réalisation du parcours", points: "3 pts" },
    { critere: "Sécurité et souplesse de la conduite, respect du code de la route", points: "10 pts" },
    { critere: "Qualité de la prise en charge et de la relation client ; capacité à apporter des informations touristiques", points: "5 pts" },
    { critere: "Facturation", points: "2 pts" },
  ],
};

const professionColors: Record<Profession, { header: string; accent: string; badge: string }> = {
  taxi: { header: "bg-amber-800", accent: "text-amber-800", badge: "bg-amber-50 text-amber-700 border-amber-200" },
  vtc: { header: "bg-emerald-700", accent: "text-emerald-700", badge: "bg-emerald-50 text-emerald-700 border-emerald-200" },
  vmdtr: { header: "bg-orange-800", accent: "text-orange-800", badge: "bg-orange-50 text-orange-700 border-orange-200" },
};

function WrittenExams({ items, label, headerClass = "bg-muted/80 border-b" }: {
  items: typeof troncCommun;
  label: string;
  headerClass?: string;
}) {
  return (
    <Card className="overflow-hidden">
      <ul className="divide-y md:hidden" aria-label={label}>
        {items.map(ep => (
          <li key={ep.code} className="p-4 text-sm">
            <p className="font-semibold"><span className="mr-2 text-primary">{ep.code}</span>{ep.label}</p>
            <p className="mt-1 text-muted-foreground">{ep.composition} · {ep.duree} · Coef. {ep.coef}</p>
            <p className="mt-1">Note éliminatoire <strong className="text-destructive whitespace-nowrap">&lt; {ep.eliminatoire}</strong></p>
          </li>
        ))}
      </ul>
      <div className="hidden md:block">
        <table aria-label={label} className="w-full text-sm">
          <thead>
            <tr className={headerClass}>
              <th scope="col" className="text-left px-4 py-3 font-semibold">Épreuve</th>
              <th scope="col" className="text-center px-3 py-3 font-semibold">Composition</th>
              <th scope="col" className="text-center px-3 py-3 font-semibold">Durée</th>
              <th scope="col" className="text-center px-3 py-3 font-semibold">Note éliminatoire</th>
              <th scope="col" className="text-center px-3 py-3 font-semibold">Coef.</th>
            </tr>
          </thead>
          <tbody>
            {items.map((ep, i) => (
              <tr key={ep.code} className={i % 2 === 0 ? "bg-background" : "bg-muted/30"}>
                <td className="px-4 py-3">
                  <span className="font-bold mr-2">{ep.code} —</span>
                  {ep.label}
                </td>
                <td className="text-center px-3 py-3 whitespace-nowrap">{ep.composition}</td>
                <td className="text-center px-3 py-3 font-medium">{ep.duree}</td>
                <td className="text-center px-3 py-3">
                  <span className="text-destructive font-semibold">&lt; {ep.eliminatoire}</span>
                </td>
                <td className="text-center px-3 py-3 font-bold">{ep.coef}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

const ExamProgramSection = ({ profession, compact }: ExamProgramSectionProps) => {
  const specifiques = epreuvesSpecifiques[profession];
  const pratique = epreuvePratique[profession];
  const colors = professionColors[profession];
  const desktopTitleClass = "text-xl font-bold mb-4 flex items-center gap-2";

  return (
    <section className="py-16 lg:py-24 bg-muted/30">
      <div className="container mx-auto px-4">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-5 md:mb-12"
        >
          <Badge className="mb-4">
            <FileText className="h-4 w-4 mr-2" />
            Examen officiel CMA
          </Badge>
          <h2 className="text-3xl lg:text-4xl font-bold mb-4">
            Composition de l'examen T3P
          </h2>
          <p className="text-lg text-muted-foreground max-w-3xl mx-auto">
            L’examen comporte <strong>7 épreuves écrites d’admissibilité</strong>, puis une <strong>épreuve pratique d’admission</strong>.
            À l’écrit, vous répondez à des questions à choix multiples (QCM) et à des questions à réponses courtes (QRC).
          </p>
        </motion.div>

        {/* Tronc commun */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-3 md:mb-8"
        >
          <CourseDetails
            compact={compact}
            desktopTitleClass={desktopTitleClass}
            title={<>
              <span className="shrink-0 w-2 h-6 bg-foreground rounded-full" />
              Tronc commun — 5 épreuves
            </>}
          >
            <WrittenExams items={troncCommun} label="Tronc commun" />
          </CourseDetails>
        </motion.div>

        {/* Épreuves spécifiques */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-3 md:mb-8"
        >
          <CourseDetails
            compact={compact}
            desktopTitleClass={desktopTitleClass}
            title={<>
              <span className={`shrink-0 w-2 h-6 rounded-full ${colors.header}`} />
              {specifiques.label}
            </>}
          >
            <WrittenExams items={specifiques.items} label={specifiques.label} headerClass={colors.header + " text-white"} />
          </CourseDetails>
          {specifiques.source && (
            <p className="mt-4 text-sm">
              <a className="text-primary underline underline-offset-4" href={specifiques.source}>
                Consulter le programme des épreuves écrites {profession === "taxi" ? "Taxi" : "VMDTR"} sur Légifrance
              </a>
            </p>
          )}
        </motion.div>

        {/* Conditions d'admissibilité */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="mb-4 md:mb-10"
        >
          <Card className="border-amber-200 bg-amber-50/50">
            <CardContent className="p-5 flex items-start gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-semibold text-amber-800 mb-1">Conditions d'admissibilité aux épreuves écrites</p>
                <p className="text-amber-700">
                  Le candidat est déclaré admissible s'il obtient une <strong>moyenne ≥ 10/20</strong> sur 
                  l'ensemble des 7 épreuves pondérées de leurs coefficients respectifs, <strong>sans note éliminatoire</strong>. 
                  La moyenne est arrondie au centième.
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        {/* Épreuve pratique */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
        >
          <CourseDetails
            compact={compact}
            desktopTitleClass={desktopTitleClass}
            title={<>
              <Award className={`shrink-0 h-5 w-5 ${colors.accent}`} />
              Épreuve pratique d'admission — {profession.toUpperCase()}
            </>}
          >
            <p className="text-muted-foreground mb-4 text-sm">
              {profession === "vtc" ? (
                <>Mise en situation professionnelle de <strong>45 minutes maximum</strong> (dont minimum 20 min de conduite). Le candidat doit réaliser une prestation de transport adaptée à la profession.</>
              ) : (
                <>
                  {profession === "taxi"
                    ? "Vous réalisez une course en taxi, de la préparation du trajet à la facturation."
                    : "Vous simulez le transport d’un passager et de ses bagages. Un membre du jury joue le rôle du client derrière vous."}
                  {" "}Vous conduisez en circulation pendant <strong>au moins 20 minutes</strong>.{" "}
                  <a className="text-primary underline underline-offset-4" href={programmes[profession].pratique}>Voir l’article 3 sur Légifrance</a>.
                </>
              )}
              {" "}Évaluation sur <strong>20 points</strong>.
            </p>

            <Card className="overflow-hidden md:mb-4">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className={`${colors.header} text-white`}>
                      <th className="text-left px-4 py-3 font-semibold">Critère d'évaluation</th>
                      <th className="text-center px-4 py-3 font-semibold">Points</th>
                    </tr>
                  </thead>
                  <tbody>
                    {pratique.map((item, i) => (
                      <tr key={i} className={i % 2 === 0 ? "bg-background" : "bg-muted/30"}>
                        <td className="px-4 py-3">{item.critere}</td>
                        <td className="text-center px-4 py-3 font-bold">{item.points}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          </CourseDetails>
          <Card className="mt-3 md:mt-0 border-green-200 bg-green-50/50">
            <CardContent className="p-5 flex items-start gap-3">
              <CheckCircle className="h-5 w-5 text-green-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm">
                <p className="font-semibold text-green-800 mb-1">Conditions d'admission à l'épreuve pratique</p>
                <p className="text-green-700">
                  Le candidat est déclaré admis s'il obtient une <strong>note ≥ 12/20</strong>. 
                  En cas d'échec, il peut se représenter encore <strong>deux fois</strong> dans 
                  un délai d'un an à compter de la publication des notes d'admissibilité.
                </p>
              </div>
            </CardContent>
          </Card>
        </motion.div>
      </div>
    </section>
  );
};

export default ExamProgramSection;
