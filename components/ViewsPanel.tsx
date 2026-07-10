"use client";

import { useState } from "react";
import type { ErrolAnalysis } from "@/lib/types";
import { t, type UILang } from "@/lib/i18n";

type PanelState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; data: ErrolAnalysis };

export default function ViewsPanel({
  state,
  lang,
  onClose
}: {
  state: PanelState;
  lang: UILang;
  onClose: () => void;
}) {
  const [activeIndex, setActiveIndex] = useState(0);

  if (state.status === "idle") return null;

  if (state.status === "loading") {
    return (
      <p className="mt-4 text-sm text-ink-muted animate-pulse">
        {t(lang, "generatingAnalysis")}
      </p>
    );
  }

  if (state.status === "error") {
    return (
      <p className="mt-4 text-sm text-red-700">
        Analyse indisponible : {state.message}
      </p>
    );
  }

  const { views, scenarios, questions, conclusion, confidence_note } = state.data;
  const active = views[Math.min(activeIndex, views.length - 1)];

  return (
    <div className="mt-4">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs text-ink-muted">{t(lang, "explanationsLabel")}</p>
        <button
          onClick={onClose}
          className="text-xs text-ink-muted hover:text-ink shrink-0"
          aria-label={t(lang, "hideExplanations")}
        >
          ✕ {t(lang, "hideExplanations")}
        </button>
      </div>
      <div className="flex flex-wrap gap-2 mb-3">
        {views.map((v, i) => (
          <button
            key={i}
            onClick={() => setActiveIndex(i)}
            className={`text-sm px-3.5 py-1.5 rounded-md transition-colors ${
              i === activeIndex
                ? "bg-accent text-white font-medium"
                : "border border-line-strong text-ink-secondary hover:border-ink hover:text-ink"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      <div className="bg-paper-soft rounded-md p-4">
        <p className="text-sm text-ink leading-relaxed">{active.text}</p>
      </div>

      {active.references.length > 0 && (
        <div className="mt-3">
          <p className="text-xs text-ink-muted mb-1.5">
            {t(lang, "referencesLabel")}
          </p>
          <ul className="space-y-1">
            {active.references.map((ref, i) => (
              <li key={i}>
                <a
                  href={ref.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-sm text-accent hover:underline"
                >
                  {ref.title} <span className="text-ink-muted">— {ref.source}</span>
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}

      {scenarios.length > 0 && (
        <div className="mt-5">
          <p className="text-xs text-ink-muted mb-2">{t(lang, "scenariosLabel")}</p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {scenarios.map((s, i) => (
              <div key={i} className="border border-line rounded-md p-3 bg-paper">
                <p className="text-xs font-medium text-accent mb-1">{s.label}</p>
                <p className="text-sm text-ink leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {questions.length > 0 && (
        <div className="mt-5">
          <p className="text-xs text-ink-muted mb-2">{t(lang, "questionsLabel")}</p>
          <ul className="space-y-1.5">
            {questions.map((q, i) => (
              <li key={i} className="text-sm text-ink leading-relaxed flex gap-2">
                <span className="text-accent shrink-0">?</span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-5 font-display italic text-base text-ink leading-relaxed">
        {conclusion}
      </p>
      <div className="mt-3 inline-flex items-center gap-2 border border-red-300 text-red-800 px-3 py-1 rounded-md">
        <span className="text-[11px] font-medium uppercase tracking-wider">
          {t(lang, "hypothesisTag")}
        </span>
      </div>
      <p className="mt-2 text-xs text-ink-muted italic">{confidence_note}</p>
    </div>
  );
}