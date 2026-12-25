// Une seule horloge, initialisée à la demande, pour la lecture du planning
// et les contrôles de disponibilité, quel que soit le fuseau du visiteur.
const createClock = () => new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/Paris",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});
let clock: Intl.DateTimeFormat;
export const parisTime = (date: Date) => (clock ??= createClock()).format(date);
