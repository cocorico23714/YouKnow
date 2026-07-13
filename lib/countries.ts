export interface CountryOption {
  code: string;
  label: string;
}

// IMPORTANT : Currents API n'accepte qu'une liste FERMÉE de codes pays (pas
// tous les pays du monde) — un code hors liste renvoie une erreur 400. Cette
// liste ne contient que les codes confirmés valides via un appel réel à
// l'API. Si tu veux en ajouter, teste d'abord le code isolément
// (ex: /api/news?theme=latest&country=XX) avant de l'ajouter ici.
export const COUNTRIES: CountryOption[] = [
  { code: "", label: "Tous les pays" },
  { code: "US", label: "États-Unis" },
  { code: "GB", label: "Royaume-Uni" },
  { code: "DE", label: "Allemagne" },
  { code: "ES", label: "Espagne" },
  { code: "IT", label: "Italie" },
  { code: "PL", label: "Pologne" },
  { code: "CA", label: "Canada" },
  { code: "AU", label: "Australie" },
  { code: "IN", label: "Inde" },
  { code: "CN", label: "Chine" },
  { code: "TW", label: "Taïwan" },
  { code: "KR", label: "Corée du Sud" },
  { code: "MY", label: "Malaisie" },
  { code: "SG", label: "Singapour" }
];