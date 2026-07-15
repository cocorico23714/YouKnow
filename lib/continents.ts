export interface ContinentOption {
  code: string; // code pays représentatif transmis aux fournisseurs (paramètre "country")
  label: string;
}

// COMPROMIS TECHNIQUE IMPORTANT : nos fournisseurs d'actualités filtrent par
// PAYS, pas par continent — il n'existe pas de paramètre "continent" côté
// API. Un vrai filtre "tous les pays d'Afrique" demanderait d'interroger
// plusieurs pays en parallèle par continent, ce qui multiplierait les appels
// réseau par 2 à 4 et viderait les quotas journaliers bien plus vite (voir
// lib/quota.ts). À la place : chaque continent est associé à UN pays
// représentatif, envoyé comme filtre pays aux fournisseurs qui le supportent.
//
// Currents (le seul fournisseur à liste fermée) ne reconnaît que certains de
// ces codes ; pour les autres, son adaptateur retombe automatiquement sur
// une recherche sans filtre pays (voir lib/providers/currents.ts) plutôt que
// d'échouer — les autres fournisseurs (moins restrictifs) respectent le
// filtre normalement.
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