import { Link, useLocation } from "react-router-dom";
import { withCampaign } from "./courseLinks";
import { onlinePath } from "@/data/online";
import tarifs from "@/data/tarifs.json";
import campus from "@/data/t3pCampus.json";

const prices = [
  {
    title: "Initiale Taxi",
    format: "5 jours ou 10 soirées",
    total: tarifs.initiale,
    href: "/formations/taxi",
    inPerson: true,
  },
  {
    title: "Initiale VTC",
    format: "5 jours ou 10 soirées",
    total: tarifs.initiale,
    href: "/formations/vtc",
    inPerson: true,
  },
  {
    title: "Initiale Moto-taxi",
    format: "5 jours ou 10 soirées",
    total: tarifs.initiale,
    href: "/formations/vmdtr",
    inPerson: true,
  },
  {
    title: "Initiale en ligne",
    format: "Théorie et premier examen, pratique sur devis",
    total: campus.prixFormationEnLigne,
    href: onlinePath,
  },
  {
    title: "Passerelle T3P",
    format: `${tarifs.dureePasserelleHeures} h vers VTC ou Moto-taxi, ${tarifs.dureePasserelleTaxiHeures} h vers Taxi`,
    total: tarifs.passerelle,
    href: "#passerelles",
  },
  {
    title: "Renouvellement VTC",
    format: `${tarifs.dureeContinueHeures} h`,
    total: tarifs.continueVTC,
    href: "/formations/continue-vtc",
  },
  {
    title: "Renouvellement Taxi",
    format: `${tarifs.dureeContinueHeures} h`,
    total: tarifs.continueTaxi,
    href: "/formations/continue-taxi",
  },
  {
    title: "Renouvellement Moto-taxi",
    format: `${tarifs.dureeContinueHeures} h`,
    total: tarifs.continueVMDTR,
    href: "/formations/continue-vmdtr",
  },
  {
    title: "Mobilité Taxi",
    format: "Taxis parisiens (75) ou taxis communaux (92)",
    total: tarifs.mobiliteGeographique,
    href: "/formations/mobilite",
  },
  {
    title: "Récupération de points",
    format: "14 h sur 2 jours",
    total: tarifs.recuperationPoints,
    href: "/stage-recuperation-points",
  },
];

const euros = new Intl.NumberFormat("fr-FR", {
  style: "currency",
  currency: "EUR",
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});
const monthly = new Intl.NumberFormat("fr-FR", { style: "currency", currency: "EUR" });

export default function CataloguePrices() {
  const { search } = useLocation();
  return (
    <div className="overflow-hidden rounded-2xl border border-border">
      <table
        className="w-full text-left text-sm"
        aria-label="Comparatif des tarifs"
        aria-describedby="conditions-alma"
      >
        <thead>
          <tr className="bg-forest text-cream">
            <th scope="col" className="px-3 py-3 md:px-4">
              Formation
            </th>
            <th scope="col" className="hidden px-4 py-3 md:table-cell">
              Format
            </th>
            <th scope="col" className="whitespace-nowrap px-3 py-3 text-right md:px-4">
              Tarif TTC
            </th>
            <th scope="col" className="hidden whitespace-nowrap px-4 py-3 text-right md:table-cell">
              4 × Alma
            </th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {prices.map(({ title, href, format, total, inPerson }) => (
            <tr key={href} className={inPerson ? "bg-gold/5" : "bg-card"}>
              <th scope="row" className="px-3 py-3 md:px-4">
                <Link
                  to={href === onlinePath ? withCampaign(href, search) : href}
                  className="text-forest underline decoration-gold underline-offset-4 hover:decoration-forest"
                >
                  {title}
                </Link>
                <span className="mt-1 block text-xs font-normal text-muted-foreground md:hidden">
                  {format}
                </span>
              </th>
              <td className="hidden px-4 py-3 text-muted-foreground md:table-cell">{format}</td>
              <td className="whitespace-nowrap px-3 py-3 text-right md:px-4">
                <span className="text-base font-black text-forest">{euros.format(total)}</span>
                <span className="mt-0.5 block text-xs font-semibold text-forest md:hidden">
                  4 × {monthly.format(total / 4)}
                </span>
              </td>
              <td className="hidden whitespace-nowrap px-4 py-3 text-right font-semibold text-forest md:table-cell">
                {monthly.format(total / 4)}/mois
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="border-t border-border bg-secondary px-4 py-3 text-sm text-forest" id="conditions-alma">
        Paiement en 4 fois sans frais sous réserve d’acceptation par Alma.
      </p>
    </div>
  );
}
