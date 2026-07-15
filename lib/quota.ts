import { cacheGet, cacheSet } from "./cache";

// Budgets journaliers volontairement PRUDENTS (en dessous des vraies limites
// gratuites, pour garder de la marge) : plus le budget est grand, plus ce
// fournisseur contribue à une part importante des 50 articles par page.
// GDELT n'a pas de quota journalier documenté (juste ~1 req/5s), donc pas de
// suivi ici — voir lib/providers/gdelt.ts pour sa propre limite.
export const DAILY_BUDGETS: Record<string, number> = {
  currents: 900, // tier gratuit ~1000/jour
  newsdata: 180, // tier gratuit ~200/jour
  gnews: 90, // tier gratuit ~100/jour
  thenewsapi: 90, // tier gratuit ~100/jour
  marketaux: 90 // tier gratuit ~100/jour
};

const DAY_MS = 24 * 60 * 60 * 1000;

function todayKey(provider: string): string {
  const day = new Date().toISOString().slice(0, 10); // "2026-07-15"
  return `quota:${provider}:${day}`;
}

// true si ce fournisseur peut encore être appelé aujourd'hui.
export function canUseProvider(provider: string): boolean {
  const budget = DAILY_BUDGETS[provider];
  if (budget === undefined) return true; // pas de budget suivi = toujours autorisé (ex: GDELT)
  const used = cacheGet<number>(todayKey(provider)) ?? 0;
  return used < budget;
}

// À appeler après un appel RÉUSSI à ce fournisseur.
export function recordProviderUsage(provider: string): void {
  if (DAILY_BUDGETS[provider] === undefined) return;
  const key = todayKey(provider);
  const used = cacheGet<number>(key) ?? 0;
  cacheSet(key, used + 1, DAY_MS);
}

export function getProviderUsage(provider: string): { used: number; budget: number | null } {
  const budget = DAILY_BUDGETS[provider] ?? null;
  const used = cacheGet<number>(todayKey(provider)) ?? 0;
  return { used, budget };
}