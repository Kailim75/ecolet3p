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
let last: { time: number; formatted: string } | undefined;

// Toutes les sessions d'un même rendu sont vérifiées au même instant.
// Seul le formatage de cet instant est partagé, jamais une disponibilité.
export function parisTime(date: Date) {
  const time = date.getTime();
  if (last?.time !== time) {
    last = { time, formatted: (clock ??= createClock()).format(time) };
  }
  return last.formatted;
}
