const RESTCOUNTRIES_BASE = "https://restcountries.com/v3.1";

export interface CountryProfile {
  name: string;
  capital?: string;
  region: string;
  population: number;
  currency?: string;
  flag: string; // emoji
}

interface RestCountryResponse {
  name: { common: string };
  capital?: string[];
  region: string;
  population: number;
  currencies?: Record<string, { name: string }>;
  flag: string;
}

export async function fetchCountryProfile(countryCode: string): Promise<CountryProfile | null> {
  try {
    const res = await fetch(`${RESTCOUNTRIES_BASE}/alpha/${countryCode}`, { cache: "no-store" });
    if (!res.ok) return null;

    const data = await res.json();
    const country: RestCountryResponse = Array.isArray(data) ? data[0] : data;
    if (!country) return null;

    const currencyName = country.currencies
      ? Object.values(country.currencies)[0]?.name
      : undefined;

    return {
      name: country.name.common,
      capital: country.capital?.[0],
      region: country.region,
      population: country.population,
      currency: currencyName,
      flag: country.flag
    };
  } catch {
    return null; // profil pays optionnel : jamais bloquant
  }
}