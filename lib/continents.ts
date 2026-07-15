export interface ContinentOption {
  code: string; // code pays représentatif transmis aux fournisseurs (paramètre "country")
  label: string;
}

// COMPROMIS TECHNIQUE IMPORTANT : Currents (notre seul fournisseur de news)
// filtre par PAYS, pas par continent — il n'existe pas de paramètre
// "continent" côté API. Un vrai filtre "tous les pays d'Afrique" demanderait
// d'interroger plusieurs pays en parallèle par continent, ce qui
// multiplierait les appels réseau et viderait le quota journalier (~1000/j)
// bien plus vite. À la place : chaque continent est associé à UN pays
// représentatif, envoyé comme filtre pays à Currents.
//
// Currents n'a qu'une liste FERMÉE de codes pays reconnus ; pour les codes
// hors de cette liste, son adaptateur retombe automatiquement sur une
// recherche sans filtre pays (voir lib/providers/currents.ts) plutôt que
// d'échouer — le filtre est alors silencieusement ignoré pour ce continent
// précis plutôt que de casser la page.
export const CONTINENTS: ContinentOption[] = [
  { code: "", label: "Tous les continents" },
  { code: "US", label: "Amérique du Nord" }, // confirmé Currents
  { code: "BR", label: "Amérique du Sud" },
  { code: "DE", label: "Europe" }, // confirmé Currents
  { code: "ZA", label: "Afrique" },
  { code: "CN", label: "Asie" }, // confirmé Currents
  { code: "AE", label: "Moyen-Orient" },
  { code: "AU", label: "Océanie" } // confirmé Currents
];