import { NextResponse } from "next/server";
import { fetchAvailableCountries } from "@/lib/newsApi";
import { cacheGet, cacheSet, TTL } from "@/lib/cache";
import { COUNTRIES } from "@/lib/countries";

// Sans ça, Next.js peut figer cette route au moment du build (une seule
// exécution, résultat mis en cache pour toujours) plutôt que de l'exécuter
// à chaque requête réelle en production.
export const dynamic = "force-dynamic";

const CACHE_KEY = "available-countries";

export async function GET() {
  const cached = cacheGet<string[]>(CACHE_KEY);
  if (cached) {
    return NextResponse.json({ codes: cached, cached: true });
  }

  try {
    const codes = await fetchAvailableCountries();
    cacheSet(CACHE_KEY, codes, TTL.COUNTRIES);
    return NextResponse.json({ codes, cached: false });
  } catch (err) {
    // Repli sur la liste statique confirmée si l'appel dynamique échoue —
    // mieux vaut une liste courte mais fiable qu'une page cassée.
    console.error("[api/countries] fallback to static list:", err);
    const fallbackCodes = COUNTRIES.map((c) => c.code).filter(Boolean);
    return NextResponse.json({ codes: fallbackCodes, cached: false, fallback: true });
  }
}