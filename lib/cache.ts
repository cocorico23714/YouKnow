// Cache mémoire simple avec expiration (TTL).
// NOTE : sur un hébergement serverless (Vercel, etc.), chaque instance peut
// repartir avec un cache vide. Pour un usage en production avec plusieurs
// instances, remplacez ceci par un cache partagé (ex: Upstash Redis, gratuit
// jusqu'à un certain volume) en gardant la même interface get/set.

interface CacheEntry<T> {
  value: T;
  expiresAt: number;
}

const store = new Map<string, CacheEntry<unknown>>();

export function cacheGet<T>(key: string): T | undefined {
  const entry = store.get(key);
  if (!entry) return undefined;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return undefined;
  }
  return entry.value as T;
}

export function cacheSet<T>(key: string, value: T, ttlMs: number): void {
  store.set(key, { value, expiresAt: Date.now() + ttlMs });
}

export const TTL = {
  NEWS: 10 * 60 * 1000, // 10 minutes : les flux d'actu changent vite
  ANALYSIS: 6 * 60 * 60 * 1000, // 6 heures : l'analyse d'un article donné ne change pas
  COUNTRIES: 24 * 60 * 60 * 1000 // 24 heures : la liste des pays disponibles change rarement
};