"use client";

import { useEffect, useState } from "react";
import type { EconomicIndicator } from "@/lib/providers/worldbank";
import type { CountryProfile } from "@/lib/providers/restcountries";
import type { WhoIndicator } from "@/lib/providers/who";
import { t, type UILang } from "@/lib/i18n";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "done"; indicators: EconomicIndicator[]; profile: CountryProfile | null; who: WhoIndicator[] };

// World Bank et REST Countries couvrent quasiment tous les pays du monde —
// bien plus large que la liste fermée de Currents pour les actus. D'où un
// sélecteur de pays séparé, propre à ce widget.
const ECONOMY_COUNTRIES = [
  "WLD", "US", "GB", "FR", "DE", "ES", "IT", "PT", "NL", "BE", "CH", "SE", "NO",
  "PL", "CA", "BR", "MX", "AR", "JP", "CN", "IN", "KR", "AU", "RU", "ZA", "NG",
  "EG", "MA", "CM", "SN", "CI", "KE", "GH", "ET", "AE", "SA", "TR", "ID", "VN",
  "TH", "PH", "PK", "BD", "SSF"
];

// countryCode initial : code World Bank ("WLD" pour le monde entier, sinon ISO2).
export default function EconomicSnapshot({
  countryCode: initialCountry,
  indicatorCodes,
  whoIndicatorCodes,
  lang
}: {
  countryCode: string;
  indicatorCodes: string[];
  whoIndicatorCodes?: string[];
  lang: UILang;
}) {
  const [countryCode, setCountryCode] = useState(initialCountry);
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    setCountryCode(initialCountry);
  }, [initialCountry]);

  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });
    const codesParam = indicatorCodes.join(",");
    const whoParam = whoIndicatorCodes?.join(",") ?? "";
    fetch(
      `/api/economy?country=${countryCode}&codes=${encodeURIComponent(codesParam)}&who=${encodeURIComponent(whoParam)}`
    )
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled) {
          setState({
            status: "done",
            indicators: json.indicators ?? [],
            profile: json.profile ?? null,
            who: json.who ?? []
          });
        }
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, [countryCode, indicatorCodes, whoIndicatorCodes]);

  const displayNames = new Intl.DisplayNames([lang === "zh" ? "zh" : lang], { type: "region" });
  function labelFor(code: string): string {
    if (code === "WLD") return t(lang, "countryAll");
    if (code === "SSF") return "Afrique subsaharienne";
    try {
      return displayNames.of(code) ?? code;
    } catch {
      return code;
    }
  }

  return (
    <div className="bg-paper rounded-2xl shadow-sm border border-line/60 p-5 mb-6">
      <div className="flex items-center justify-between mb-3">
        <p className="text-xs uppercase tracking-wider text-ink-muted">
          Instantané économique (Banque mondiale{state.status === "done" && state.profile ? " · REST Countries" : ""})
        </p>
        <select
          value={countryCode}
          onChange={(e) => setCountryCode(e.target.value)}
          className="text-xs bg-paper-soft border border-line-strong rounded-full px-3 py-1.5 focus:outline-none focus:border-accent"
          aria-label={t(lang, "economyCountryLabel")}
        >
          {ECONOMY_COUNTRIES.map((code) => (
            <option key={code} value={code}>
              {labelFor(code)}
            </option>
          ))}
        </select>
      </div>

      {state.status === "loading" && (
        <p className="text-sm text-ink-muted animate-pulse">{t(lang, "loading")}</p>
      )}

      {state.status === "done" && state.indicators.length === 0 && !state.profile && (
        <p className="text-sm text-ink-muted">Pas de donnée disponible pour ce pays.</p>
      )}

      {state.status === "done" && (state.indicators.length > 0 || state.profile) && (
        <>
          {state.profile && (
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-line">
              <span className="text-2xl">{state.profile.flag}</span>
              <div className="text-sm text-ink-secondary">
                <span className="font-medium text-ink">{state.profile.name}</span>
                {state.profile.capital && <> · Capitale : {state.profile.capital}</>}
                {" · "}Population : {state.profile.population.toLocaleString(lang)}
                {state.profile.currency && <> · Monnaie : {state.profile.currency}</>}
              </div>
            </div>
          )}

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
            {state.indicators.map((ind) => (
              <div key={ind.code}>
                <p className="text-xs text-ink-muted">
                  {ind.label} ({ind.year})
                </p>
                <p className="text-lg font-medium text-ink">
                  {ind.value}
                  {ind.unit}
                </p>
              </div>
            ))}
          </div>

          {state.who.length > 0 && (
            <div className="mt-4 pt-4 border-t border-line">
              <p className="text-[11px] uppercase tracking-wider text-ink-muted mb-2">
                {t(lang, "whoDataLabel")}
              </p>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                {state.who.map((ind) => (
                  <div key={ind.code}>
                    <p className="text-xs text-ink-muted">
                      {ind.label} ({ind.year})
                    </p>
                    <p className="text-lg font-medium text-ink">
                      {ind.value}
                      {ind.unit}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}