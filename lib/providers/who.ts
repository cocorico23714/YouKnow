const WHO_BASE = "https://ghoapi.azureedge.net/api";

export interface WhoIndicator {
  code: string;
  label: string;
  value: number;
  unit: string;
  year: number;
}

// Catalogue restreint et volontairement complémentaire à World Bank (pas de
// doublon sur l'espérance de vie, déjà couverte ailleurs). API publique de
// l'OMS, gratuite, sans clé — mais pas de garantie de disponibilité
// contractuelle, comme souvent avec les API d'organisations publiques.
export const WHO_INDICATOR_CATALOG: Record<string, { label: string; unit: string }> = {
  MDG_0000000026: { label: "Mortalité maternelle (pour 100 000 naissances)", unit: "" },
  WHS4_100: { label: "Couverture vaccinale (rougeole)", unit: "%" },
  M_Est_tob_curr: { label: "Prévalence du tabagisme", unit: "%" }
};

interface WhoDataPoint {
  SpatialDim: string; // code pays ISO3
  TimeDim: number; // année
  NumericValue: number | null;
}

interface WhoResponse {
  value: WhoDataPoint[];
}

// countryCode : code ISO3 (l'OMS n'utilise pas l'ISO2 comme World Bank).
export async function fetchWhoIndicators(
  countryCodeIso3: string,
  codes: string[]
): Promise<WhoIndicator[]> {
  const results = await Promise.allSettled(
    codes.map(async (code) => {
      const meta = WHO_INDICATOR_CATALOG[code];
      if (!meta) throw new Error(`Indicateur OMS inconnu : ${code}`);

      const url = `${WHO_BASE}/${code}?$filter=SpatialDim eq '${countryCodeIso3}'&$orderby=TimeDim desc`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`OMS (${code}) a répondu ${res.status}`);

      const data: WhoResponse = await res.json();
      const point = data.value?.find((d) => d.NumericValue !== null);
      if (!point) throw new Error(`Pas de donnée OMS disponible pour ${code}`);

      return {
        code,
        label: meta.label,
        value: Math.round(point.NumericValue! * 10) / 10,
        unit: meta.unit,
        year: point.TimeDim
      } satisfies WhoIndicator;
    })
  );

  return results
    .filter((r): r is PromiseFulfilledResult<WhoIndicator> => r.status === "fulfilled")
    .map((r) => r.value);
}