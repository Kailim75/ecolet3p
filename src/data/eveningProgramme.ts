import rates from "./tarifs.json";

// Le temps passé en cours est distinct de la durée totale du parcours.
export const eveningHours = rates.dureeInitialeHeures + rates.conduiteInitialeHeures + rates.examenBlancSoirHeures;
export const eveningProgramme = `${rates.dureeInitialeHeures} h de cours, ${rates.conduiteInitialeHeures} h de conduite et ${rates.examenBlancSoirHeures} h d’examen blanc`;
