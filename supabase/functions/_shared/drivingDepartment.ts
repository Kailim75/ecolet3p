/**
 * La conduite se réserve en ligne uniquement pour les examens pratiques passés à Paris.
 * Un département non renseigné reste accepté : la saisie est facultative dans l'administration.
 */
export const canBookDrivingOnline = (department: string | null | undefined): boolean => {
  const value = department?.trim();
  return !value || value === "75";
};
