export interface CountryOption {
  code: string;
  label: string;
}

// Currents est le seul fournisseur avec une liste FERMÉE et stricte de codes
// pays (une erreur 400 sinon) — les autres (GNews, NewsData.io, TheNewsAPI,
// Marketaux) acceptent en général n'importe quel code ISO2 standard sans
// liste fermée. Cette liste représente donc les pays qu'on peut raisonnablement
// proposer à travers l'ensemble de nos fournisseurs. Le sélecteur tente
// d'abord de récupérer la vraie liste Currents en direct (voir Header.tsx et
// app/api/countries/route.ts) ; celle-ci sert de repli.
export const COUNTRIES: CountryOption[] = [
  { code: "", label: "Tous les pays" },
  { code: "US", label: "États-Unis" },
  { code: "GB", label: "Royaume-Uni" },
  { code: "FR", label: "France" },
  { code: "DE", label: "Allemagne" },
  { code: "ES", label: "Espagne" },
  { code: "IT", label: "Italie" },
  { code: "PT", label: "Portugal" },
  { code: "NL", label: "Pays-Bas" },
  { code: "BE", label: "Belgique" },
  { code: "CH", label: "Suisse" },
  { code: "SE", label: "Suède" },
  { code: "NO", label: "Norvège" },
  { code: "PL", label: "Pologne" },
  { code: "CA", label: "Canada" },
  { code: "BR", label: "Brésil" },
  { code: "MX", label: "Mexique" },
  { code: "AR", label: "Argentine" },
  { code: "JP", label: "Japon" },
  { code: "CN", label: "Chine" },
  { code: "IN", label: "Inde" },
  { code: "KR", label: "Corée du Sud" },
  { code: "AU", label: "Australie" },
  { code: "RU", label: "Russie" },
  { code: "ZA", label: "Afrique du Sud" },
  { code: "NG", label: "Nigeria" },
  { code: "EG", label: "Égypte" },
  { code: "MA", label: "Maroc" },
  { code: "CM", label: "Cameroun" },
  { code: "SN", label: "Sénégal" },
  { code: "CI", label: "Côte d'Ivoire" },
  { code: "KE", label: "Kenya" },
  { code: "GH", label: "Ghana" },
  { code: "ET", label: "Éthiopie" },
  { code: "AE", label: "Émirats arabes unis" },
  { code: "SA", label: "Arabie saoudite" },
  { code: "TR", label: "Turquie" },
  { code: "ID", label: "Indonésie" },
  { code: "VN", label: "Vietnam" },
  { code: "TH", label: "Thaïlande" },
  { code: "PH", label: "Philippines" },
  { code: "PK", label: "Pakistan" },
  { code: "BD", label: "Bangladesh" },
  { code: "TW", label: "Taïwan" },
  { code: "MY", label: "Malaisie" },
  { code: "SG", label: "Singapour" }
];