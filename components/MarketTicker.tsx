"use client";

import { useEffect, useState } from "react";
import type { IndexQuote } from "@/lib/providers/stooq";
import { t, type UILang } from "@/lib/i18n";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "done"; quotes: IndexQuote[] };

// Cotations d'indices via Stooq (gratuit, sans clé) — remplace Finnhub.
export default function MarketTicker({ lang }: { lang: UILang }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/markets")
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled) setState({ status: "done", quotes: json.quotes ?? [] });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status !== "done" || state.quotes.length === 0) return null;

  return (
    <div className="bg-paper rounded-2xl shadow-sm border border-line/60 p-5 mb-6">
      <p className="text-xs uppercase tracking-wider text-ink-muted mb-3">
        {t(lang, "marketDataLabel")}
      </p>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {state.quotes.map((q) => (
          <div key={q.symbol} className="text-sm">
            <p className="text-ink-muted text-xs">{q.label}</p>
            <p className="font-medium text-ink">{q.price.toFixed(2)}</p>
            <p className={q.change >= 0 ? "text-emerald-600 text-xs" : "text-red-600 text-xs"}>
              {q.change >= 0 ? "▲" : "▼"} {q.percentChange.toFixed(2)}%
            </p>
          </div>
        ))}
      </div>
    </div>
  );
}