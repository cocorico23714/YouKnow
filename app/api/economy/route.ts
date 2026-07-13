import { NextRequest, NextResponse } from "next/server";
import { fetchEconomicIndicators, DEFAULT_INDICATORS } from "@/lib/providers/worldbank";
import { fetchCountryProfile } from "@/lib/providers/restcountries";
import { fetchWhoIndicators } from "@/lib/providers/who";
import { ISO2_TO_ISO3 } from "@/lib/countryCodes";
import { cacheGet, cacheSet, TTL } from "@/lib/cache";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  // "WLD" = code World Bank pour "Monde entier", utilisé par défaut.
  const country = searchParams.get("country")?.toUpperCase() || "WLD";
  const codesParam = searchParams.get("codes");
  const codes = codesParam ? codesParam.split(",").filter(Boolean) : DEFAULT_INDICATORS;
  const whoParam = searchParams.get("who");
  const whoCodes = whoParam ? whoParam.split(",").filter(Boolean) : [];

  const cacheKey = `economy:${country}:${codes.join("-")}:${whoCodes.join("-")}`;
  const cached = cacheGet<{
    indicators: Awaited<ReturnType<typeof fetchEconomicIndicators>>;
    profile: Awaited<ReturnType<typeof fetchCountryProfile>>;
    who: Awaited<ReturnType<typeof fetchWhoIndicators>>;
  }>(cacheKey);
  if (cached) {
    return NextResponse.json({ ...cached, cached: true });
  }

  // L'OMS utilise des codes ISO3, contrairement à World Bank (ISO2/agrégats
  // comme "WLD"/"SSF"). Pas de correspondance connue pour les agrégats :
  // on n'interroge l'OMS que pour un pays précis et mappé.
  const iso3 = ISO2_TO_ISO3[country];

  const [indicators, profile, who] = await Promise.all([
    fetchEconomicIndicators(country, codes).catch(() => []),
    country === "WLD" ? Promise.resolve(null) : fetchCountryProfile(country),
    whoCodes.length > 0 && iso3 ? fetchWhoIndicators(iso3, whoCodes).catch(() => []) : Promise.resolve([])
  ]);

  const result = { indicators, profile, who };
  cacheSet(cacheKey, result, TTL.ANALYSIS);
  return NextResponse.json({ ...result, cached: false });
}