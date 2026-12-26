// Les dates du planning sont des jours civils ISO, indépendants du fuseau du visiteur.
// Les formats natifs évitent de charger un calendrier et une locale au premier écran.
const dateFormat = (year: boolean) => new Intl.DateTimeFormat("fr-FR", {
  timeZone: "UTC", day: "numeric", month: "long", ...(year && { year: "numeric" }),
});
let complete: Intl.DateTimeFormat;
let short: Intl.DateTimeFormat;

export function formatSessionPeriod(startDate: string, endDate?: string | null): string {
  complete ??= dateFormat(true);
  const start = new Date(startDate);
  if (!endDate || endDate === startDate) return complete.format(start);
  const end = new Date(endDate);
  const sameYear = start.getUTCFullYear() === end.getUTCFullYear();
  const first = !sameYear ? complete.format(start) :
    start.getUTCMonth() === end.getUTCMonth() ? start.getUTCDate() : (short ??= dateFormat(false)).format(start);
  return `du ${first} au ${complete.format(end)}`;
}
