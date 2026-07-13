const WORLDBANK_BASE = "https://api.worldbank.org/v2";

export interface EconomicIndicator {
  code: string;
  label: string;
  value: number;
  unit: string;
  year: number;
}

// Catalogue des indicateurs World Bank utilisés sur le site. Codes officiels
// vérifiables sur https://data.worldbank.org/indicator — l'API est
// entièrement gratuite, sans clé, sans quota documenté (mais sans garantie
// de disponibilité contractuelle non plus).
export const INDICATOR_CATALOG: Record<string, { label: string; unit: string }> = {
  "NY.GDP.MKTP.KD.ZG": { label: "Croissance du PIB", unit: "%" },
  "FP.CPI.TOTL.ZG": { label: "Inflation", unit: "%" },
  "SL.UEM.TOTL.ZS": { label: "Chômage", unit: "%" },
  "SP.POP.GROW": { label: "Croissance démographique", unit: "%" },
  "SP.DYN.LE00.IN": { label: "Espérance de vie", unit: " ans" },
  "EN.ATM.CO2E.PC": { label: "Émissions de CO2 par habitant", unit: " t" },
  "EG.FEC.RNEW.ZS": { label: "Part des énergies renouvelables", unit: "%" },
  "IT.NET.USER.ZS": { label: "Population utilisant internet", unit: "%" },
  "IT.CEL.SETS.P2": { label: "Abonnements mobiles (pour 100 hab.)", unit: "" },
  "SI.POV.DDAY": { label: "Taux de pauvreté extrême", unit: "%" },
  "GC.DOD.TOTL.GD.ZS": { label: "Dette publique", unit: "% du PIB" },
  "NE.EXP.GNFS.ZS": { label: "Exportations", unit: "% du PIB" },
  "NE.IMP.GNFS.ZS": { label: "Importations", unit: "% du PIB" },
  "SP.URB.TOTL.IN.ZS": { label: "Population urbaine", unit: "%" },
  "SL.TLF.CACT.FE.ZS": { label: "Participation des femmes au marché du travail", unit: "%" },
  "DT.ODA.ODAT.CD": { label: "Aide au développement reçue", unit: " $ US" },
  "SE.ADT.LITR.ZS": { label: "Taux d'alphabétisation", unit: "%" },
  "BX.KLT.DINV.WD.GD.ZS": { label: "Investissements directs étrangers", unit: "% du PIB" }
};

// Les 3 indicateurs par défaut, utilisés si aucun code précis n'est demandé
// (comportement historique du composant EconomicSnapshot).
export const DEFAULT_INDICATORS = ["NY.GDP.MKTP.KD.ZG", "FP.CPI.TOTL.ZG", "SL.UEM.TOTL.ZS"];

interface WorldBankDataPoint {
  date: string;
  value: number | null;
}

// countryCode : code ISO2/ISO3 ou agrégat World Bank ("WLD" = monde entier,
// "SSF" = Afrique subsaharienne, etc.)
export async function fetchEconomicIndicators(
  countryCode: string,
  codes: string[] = DEFAULT_INDICATORS
): Promise<EconomicIndicator[]> {
  const results = await Promise.allSettled(
    codes.map(async (code) => {
      const meta = INDICATOR_CATALOG[code];
      if (!meta) throw new Error(`Indicateur inconnu : ${code}`);

      const url = `${WORLDBANK_BASE}/country/${countryCode}/indicator/${code}?format=json&per_page=10&mrnev=1`;
      const res = await fetch(url, { cache: "no-store" });
      if (!res.ok) throw new Error(`World Bank (${code}) a répondu ${res.status}`);

      const json: unknown = await res.json();
      // La réponse World Bank est un tableau [metadata, data[]].
      const data = Array.isArray(json) ? (json[1] as WorldBankDataPoint[] | null) : null;
      const point = data?.find((d) => d.value !== null);
      if (!point || point.value === null) {
        throw new Error(`Pas de donnée disponible pour ${code}`);
      }

      return {
        code,
        label: meta.label,
        value: Math.round(point.value * 100) / 100,
        unit: meta.unit,
        year: parseInt(point.date, 10)
      } satisfies EconomicIndicator;
    })
  );

  return results
    .filter((r): r is PromiseFulfilledResult<EconomicIndicator> => r.status === "fulfilled")
    .map((r) => r.value);
}

// Version "compacte" pour l'injection dans le prompt Groq : une ligne de
// texte plutôt qu'un objet structuré.
export function formatIndicatorsAsText(indicators: EconomicIndicator[]): string {
  if (indicators.length === 0) return "";
  return indicators
    .map((i) => `${i.label} (${i.year}) : ${i.value}${i.unit}`)
    .join(" ; ");
}