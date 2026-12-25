type RegistrationDetails = {
  street: string;
  postalCode: string;
  city: string;
  cardNumber: string;
};

// Chaque valeur tient sur une ligne. Le récepteur Campus refuse toute clé JSON supplémentaire.
// Garder ce bloc en fin de message et synchroniser son format avec docs/integration-crm.
export function registrationDetails(values: RegistrationDetails, withCard: boolean) {
  const clean = (value: string) => value.replace(/[\r\n\u2028\u2029]+/g, " ").trim();
  return [
    "Dossier École T3P · v1",
    "Adresse postale : " + clean(values.street),
    "Code postal : " + clean(values.postalCode),
    "Ville : " + clean(values.city),
    ...(withCard ? ["Numéro de carte professionnelle : " + clean(values.cardNumber)] : []),
  ];
}
