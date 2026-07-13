"use client";

import { useEffect, useState } from "react";
import type { Quote, MarketNewsItem } from "@/lib/providers/finnhub";
import { t, type UILang } from "@/lib/i18n";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "done"; quotes: Quote[]; news: MarketNewsItem[] };

export default function MarketTicker({ lang }: { lang: UILang }) {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    let cancelled = false;
    fetch("/api/markets")
      .then((r) => r.json())
      .then((json) => {
        if (!cancelled) setState({ status: "done", quotes: json.quotes ?? [], news: json.news ?? [] });
      })
      .catch(() => {
        if (!cancelled) setState({ status: "error" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  if (state.status !== "done") return null;
  if (state.quotes.length === 0 && state.news.length === 0) return null;

  return (
    <div className="bg-paper rounded-2xl shadow-sm border border-line/60 p-5 mb-6">
      <p className="text-xs uppercase tracking-wider text-ink-muted mb-3">
        {t(lang, "marketDataLabel")}
      </p>

      {state.quotes.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
          {state.quotes.map((q) => (
            <div key={q.symbol} className="text-sm">
              <p className="text-ink-muted text-xs">{q.label}</p>
              <p className="font-medium text-ink">${q.price.toFixed(2)}</p>
              <p className={q.change >= 0 ? "text-emerald-600 text-xs" : "text-red-600 text-xs"}>
                {q.change >= 0 ? "▲" : "▼"} {q.percentChange.toFixed(2)}%
              </p>
            </div>
          ))}
        </div>
      )}

      {state.news.length > 0 && (
        <div className="border-t border-line pt-3">
          <p className="text-xs text-ink-muted mb-2">{t(lang, "marketNewsLabel")}</p>
          <ul className="space-y-1.5">
            {state.news.slice(0, 5).map((n, i) => (
              <li key={i}>
                <a
                  href={n.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-accent hover:underline"
                >
                  {n.headline}
                </a>
                <span className="text-ink-muted text-xs"> — {n.source}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}