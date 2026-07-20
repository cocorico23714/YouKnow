"use client";

import { useState } from "react";
import type { ErrolAnalysis, Scenario } from "@/lib/types";
import { t, type UILang } from "@/lib/i18n";

type PanelState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; data: ErrolAnalysis };

const PROBABILITY_STYLE: Record<Scenario["probability"], string> = {
  "Élevée": "bg-success-soft text-success border-success/30",
  "Modérée": "bg-amber-50 text-amber-800 border-amber-200",
  "Faible mais à surveiller": "bg-ink/5 text-ink-secondary border-line-strong"
};

function MechanismIcon() {
  return (
    <svg viewBox="0 0 20 20" className="w-3.5 h-3.5" fill="none">
      <circle cx="10" cy="10" r="3" stroke="currentColor" strokeWidth="1.5" />
      <path
        d="M10 2v2M10 16v2M2 10h2M16 10h2M4.2 4.2l1.4 1.4M14.4 14.4l1.4 1.4M4.2 15.8l1.4-1.4M14.4 5.6l1.4-1.4"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

function CauseIcon() {
  return (
    <svg viewBox="0 0 20 20" className="w-3.5 h-3.5" fill="none">
      <path d="M3 10h11M10 5l4.5 5-4.5 5" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function ConsequenceIcon() {
  return (
    <svg viewBox="0 0 20 20" className="w-3.5 h-3.5" fill="none">
      <circle cx="10" cy="10" r="7" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="10" cy="10" r="3.2" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="10" cy="10" r="0.9" fill="currentColor" />
    </svg>
  );
}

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
  const [speaking, setSpeaking] = useState(false);

  // Synthèse vocale native du navigateur : gratuite, aucune clé API, tout
  // se passe côté client. Qualité de voix variable selon l'appareil du
  // lecteur — c'est une vraie limite de cette approche, pas un bug.
  function speak(text: string) {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    window.speechSynthesis.cancel();
    if (speaking) {
      setSpeaking(false);
      return;
    }
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = lang === "fr" ? "fr-FR" : "en-US";
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  }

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
      <p className="mt-4 text-sm text-danger">
        Analyse indisponible : {state.message}
      </p>
    );
  }

  const { views, scenarios, questions, conclusion, confidence_note } = state.data;
  const active = views[Math.min(activeIndex, views.length - 1)];

  return (
    <div className="mt-5 pt-5 border-t border-line/60">
      <p className="text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-3">
        {t(lang, "explanationsLabel")}
      </p>

      <div className="flex flex-wrap gap-2 mb-4">
        {views.map((v, i) => (
          <button
            key={i}
            onClick={() => setActiveIndex(i)}
            className={`text-sm px-3.5 py-1.5 rounded-full transition-colors ${
              i === activeIndex
                ? "bg-accent text-white font-medium"
                : "border border-line-strong text-ink-secondary hover:border-ink hover:text-ink"
            }`}
          >
            {v.label}
          </button>
        ))}
      </div>

      {/* Vue structurée en 3 temps : mécanisme -> cause probable -> conséquence potentielle. */}
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs text-ink-muted">
          {active.label}
        </p>
        <button
          onClick={() =>
            speak(`${active.mechanism} ${active.probableCause} ${active.potentialConsequence}`)
          }
          className="flex items-center gap-1.5 text-xs text-ink-secondary hover:text-accent transition-colors"
        >
          <svg viewBox="0 0 20 20" className="w-3.5 h-3.5" fill="none">
            <path d="M4 8v4h3l4 3V5L7 8H4Z" fill="currentColor" />
            {!speaking ? (
              <path d="M13 7c1 1 1 5 0 6" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
            ) : (
              <rect x="12.5" y="7" width="2.5" height="6" rx="0.5" fill="currentColor" />
            )}
          </svg>
          {speaking ? t(lang, "audioStop") : t(lang, "audioListen")}
        </button>
      </div>
      <div className="bg-paper-soft rounded-xl border border-line/60 p-4 md:p-5 space-y-4">
        <div>
          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1.5">
            <MechanismIcon />
            {t(lang, "mechanismLabel")}
          </p>
          <p className="text-sm text-ink leading-relaxed">{active.mechanism}</p>
        </div>
        <div className="pt-3.5 border-t border-line/60">
          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-accent font-medium mb-1.5">
            <CauseIcon />
            {t(lang, "probableCauseLabel")}
          </p>
          <p className="text-sm text-ink leading-relaxed">{active.probableCause}</p>
        </div>
        <div className="pt-3.5 border-t border-line/60">
          <p className="flex items-center gap-1.5 text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-1.5">
            <ConsequenceIcon />
            {t(lang, "potentialConsequenceLabel")}
          </p>
          <p className="text-sm text-ink leading-relaxed">{active.potentialConsequence}</p>
        </div>
      </div>

      {active.references.length > 0 && (
        <div className="mt-3.5">
          <p className="text-xs text-ink-muted mb-1.5">{t(lang, "referencesLabel")}</p>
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
        <div className="mt-6">
          <p className="text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-2.5">
            {t(lang, "scenariosLabel")}
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {scenarios.map((s, i) => (
              <div key={i} className="border border-line rounded-xl p-3.5 bg-paper">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <p className="text-xs font-medium text-ink">{s.label}</p>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded border shrink-0 ${PROBABILITY_STYLE[s.probability] ?? PROBABILITY_STYLE["Modérée"]}`}
                  >
                    {s.probability}
                  </span>
                </div>
                <p className="text-sm text-ink leading-relaxed">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {questions.length > 0 && (
        <div className="mt-6">
          <p className="text-[11px] uppercase tracking-wider text-ink-muted font-medium mb-2.5">
            {t(lang, "questionsLabel")}
          </p>
          <ul className="space-y-2">
            {questions.map((q, i) => (
              <li key={i} className="text-sm text-ink leading-relaxed flex gap-2.5">
                <span className="text-accent font-medium shrink-0">{i + 1}.</span>
                <span>{q}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <p className="mt-6 font-display italic text-base text-ink leading-relaxed">
        {conclusion}
      </p>
      <div className="mt-3 inline-flex items-center gap-2 border border-danger/30 text-danger px-3 py-1 rounded-full">
        <span className="text-[11px] font-medium uppercase tracking-wider">
          {t(lang, "hypothesisTag")}
        </span>
      </div>
      <p className="mt-2 text-xs text-ink-muted italic">{confidence_note}</p>
    </div>
  );
}