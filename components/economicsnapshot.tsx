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

// Plus de sélecteur de pays interne : le pays affiché suit désormais le
// filtre CONTINENT global du site (voir Header.tsx / page.tsx), ou le pays
// par défaut du thème si aucun continent n'est sélectionné. Un seul point
// de contrôle géographique pour tout le site, plus simple à comprendre.
export default function EconomicSnapshot({
  countryCode,
  indicatorCodes,
  whoIndicatorCodes,
  lang
}: {
  countryCode: string;
  indicatorCodes: string[];
  whoIndicatorCodes?: string[];
  lang: UILang;
}) {
  const [state, setState] = useState<State>({ status: "loading" });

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

  if (state.status === "loading") {
    return (
      <div className="bg-paper rounded-2xl shadow-sm border border-line/60 p-5 mb-6">
        <p className="text-sm text-ink-muted animate-pulse">{t(lang, "loading")}</p>
      </div>
    );
  }

  if (state.status === "error" || (state.indicators.length === 0 && !state.profile)) {
    return null;
  }

  return (
    <div className="bg-paper rounded-2xl shadow-sm border border-line/60 p-5 mb-6">
      <p className="text-xs uppercase tracking-wider text-ink-muted mb-3">
        Instantané économique (Banque mondiale{state.profile ? " · REST Countries" : ""})
      </p>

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
    </div>
  );
}
