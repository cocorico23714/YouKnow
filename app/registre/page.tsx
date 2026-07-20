"use client";

import { useEffect, useState } from "react";
import type { ScenarioRecord, CalibrationScore } from "@/lib/scenarios";

type State =
  | { status: "loading" }
  | { status: "error" }
  | { status: "done"; calibration: CalibrationScore; verified: ScenarioRecord[] };

const VERDICT_STYLE: Record<string, string> = {
  "réalisé": "bg-success-soft text-success border-success/30",
  "non réalisé": "bg-danger-soft text-danger border-danger/30",
  incertain: "bg-ink/5 text-ink-secondary border-line-strong"
};

const MIN_SAMPLE_SIZE = 15;

export default function RegistryPage() {
  const [state, setState] = useState<State>({ status: "loading" });

  useEffect(() => {
    fetch("/api/registry")
      .then((r) => r.json())
      .then((json) => setState({ status: "done", calibration: json.calibration, verified: json.verified }))
      .catch(() => setState({ status: "error" }));
  }, []);

  return (
    <main className="min-h-screen bg-paper-soft">
      <header className="bg-paper shadow-sm">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 py-5 flex items-center gap-3">
          <a href="/" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="YouKnow" className="h-9 w-9" />
            <span className="font-display text-xl text-ink tracking-tight">YouKnow</span>
          </a>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-8">
        <h1 className="font-display text-2xl text-ink mb-2">Registre des scénarios</h1>
        <p className="text-sm text-ink-secondary leading-relaxed mb-8 max-w-2xl">
          Chaque scénario généré par Errol est réexaminé environ deux mois plus tard, à la
          lumière de l'actualité la plus récente sur le même sujet. Ce registre montre les
          verdicts — y compris ceux qui ne se sont pas réalisés. C'est une vérification par
          recoupement automatique, pas un jugement éditorial humain.
        </p>

        {state.status === "loading" && (
          <p className="text-sm text-ink-muted animate-pulse">Chargement...</p>
        )}
        {state.status === "error" && (
          <p className="text-sm text-danger">Impossible de charger le registre pour le moment.</p>
        )}

        {state.status === "done" && (
          <>
            <div
              className="rounded-2xl shadow-sm border border-accent/20 p-6 mb-8"
              style={{ background: "linear-gradient(135deg, #FFFFFF 0%, #E4F3F5 100%)" }}
            >
              <p className="text-xs uppercase tracking-wider text-accent font-medium mb-3">
                Score de calibration
              </p>
              {state.calibration.totalVerified < MIN_SAMPLE_SIZE ? (
                <p className="text-sm text-ink-secondary">
                  En cours de constitution — {state.calibration.totalVerified} scénario
                  {state.calibration.totalVerified > 1 ? "s" : ""} vérifié
                  {state.calibration.totalVerified > 1 ? "s" : ""} pour l'instant. Un échantillon
                  trop petit ne donnerait pas un pourcentage fiable ; ce seuil (
                  {MIN_SAMPLE_SIZE}) affiche un vrai chiffre dès qu'il est atteint.
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {Object.entries(state.calibration.percentByProbability).map(([prob, stats]) => (
                    <div key={prob}>
                      <p className="text-3xl font-display text-accent">
                        {Math.round((stats.realise / stats.total) * 100)}%
                      </p>
                      <p className="text-xs text-ink-muted mt-1">
                        {prob} ({stats.total} vérifiés)
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {state.verified.length === 0 ? (
              <p className="text-sm text-ink-muted">
                Aucun scénario vérifié pour l'instant — reviens dans quelques semaines.
              </p>
            ) : (
              <div className="space-y-4">
                {state.verified.map((s) => (
                  <div key={s.id} className="bg-paper rounded-2xl border border-line/60 p-5">
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <p className="text-sm font-medium text-ink">{s.label}</p>
                      <span
                        className={`text-[11px] px-2 py-0.5 rounded-full border shrink-0 ${VERDICT_STYLE[s.verdict ?? "incertain"]}`}
                      >
                        {s.verdict}
                      </span>
                    </div>
                    <p className="text-sm text-ink-secondary leading-relaxed mb-2">
                      {s.scenario_text}
                    </p>
                    {s.verdict_reasoning && (
                      <p className="text-xs text-ink-muted italic leading-relaxed mb-2">
                        {s.verdict_reasoning}
                      </p>
                    )}
                    <div className="flex items-center justify-between text-xs text-ink-muted mt-3 pt-3 border-t border-line/60">
                      <span className="truncate pr-4">
                        {s.theme_label} — {s.article_title}
                      </span>
                      {s.article_url && (
                        <a
                          href={s.article_url}
                          target="_blank"
                          rel="noreferrer"
                          className="text-accent hover:underline shrink-0"
                        >
                          Source ↗
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  );
}