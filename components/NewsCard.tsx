"use client";

import { useState } from "react";
import type { Article, ErrolAnalysis } from "@/lib/types";
import { getTheme } from "@/lib/themes";
import { t, type UILang } from "@/lib/i18n";
import ViewsPanel from "./ViewsPanel";
import ArticleReader from "./ArticleReader";
import ErrolChat from "./ErrolChat";

type AnalysisState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; data: ErrolAnalysis };

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diffMs / 60000);
  if (mins < 1) return "à l'instant";
  if (mins < 60) return `il y a ${mins} min`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `il y a ${hrs} h`;
  return `il y a ${Math.floor(hrs / 24)} j`;
}

export default function NewsCard({
  article,
  featured = false,
  lang
}: {
  article: Article;
  featured?: boolean;
  lang: UILang;
}) {
  const [analysis, setAnalysis] = useState<AnalysisState>({ status: "idle" });
  const [panelOpen, setPanelOpen] = useState(false);
  const [readerOpen, setReaderOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const theme = getTheme(article.theme);

  async function handleToggleViews() {
    if (analysis.status === "idle") {
      setPanelOpen(true);
      await runAnalysis();
    } else {
      setPanelOpen((v) => !v);
    }
  }
  async function runAnalysis() {
    setAnalysis({ status: "loading" });
    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: article.id,
          title: article.title,
          description: article.description,
          source: article.source,
          theme: article.theme
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur inconnue");
      setAnalysis({ status: "done", data: json.analysis });
    } catch (err) {
      setAnalysis({
        status: "error",
        message: err instanceof Error ? err.message : "Erreur inconnue"
      });
    }
  }

  return (
    <article className="bg-paper rounded-2xl overflow-hidden flex flex-col border border-line/60 shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
      {article.image && (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={article.image} alt="" className="w-full aspect-video object-cover" />
      )}

      <div className="p-5 md:p-6 flex flex-col flex-1">
        <div className="flex items-center justify-between gap-2 mb-3">
          <span
            className="inline-block text-[11px] font-medium px-3 py-1 rounded-full w-fit tracking-wide"
            style={{ backgroundColor: theme.bg, color: theme.text }}
          >
            {theme.label}
          </span>
          <p className="text-xs text-ink-muted shrink-0">
            <span className="font-feature-tnum">{timeAgo(article.publishedAt)}</span>
          </p>
        </div>

        <h2
          className={`font-display font-medium text-ink leading-snug mb-2 ${
            featured ? "text-[26px] leading-[1.3]" : "text-lg"
          }`}
        >
          {article.title}
        </h2>

        <p className="text-xs text-ink-muted mb-2.5">{article.source.name}</p>

        {article.description && (
          <p
            className={`text-[14.5px] text-ink-secondary leading-relaxed mb-4 ${
              featured ? "" : "line-clamp-3"
            }`}
          >
            {article.description}
          </p>
        )}

        <div className="mt-auto pt-1">
          <button
            onClick={() => setReaderOpen(true)}
            className="inline-flex items-center gap-2 text-sm bg-ink text-paper px-4 py-2 rounded-full hover:bg-ink/85 transition-colors w-fit"
          >
            {t(lang, "readArticle")}
          </button>

          <div className="mt-4 pt-4 border-t border-line/60 flex items-center gap-5 flex-wrap">
            <button
              onClick={handleToggleViews}
              className="flex items-center gap-1.5 text-sm text-ink-secondary hover:text-accent transition-colors"
            >
              <svg viewBox="0 0 20 20" className="w-4 h-4 shrink-0" fill="none">
                <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="1.6" />
                <line x1="12.7" y1="12.7" x2="17" y2="17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
              {analysis.status === "idle"
                ? t(lang, "viewExplanations")
                : panelOpen
                ? t(lang, "hideExplanations")
                : t(lang, "reviewExplanations")}
            </button>

            <button
              onClick={() => setChatOpen((v) => !v)}
              className="flex items-center gap-1.5 text-sm text-ink-secondary hover:text-accent transition-colors"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/errol-icon.svg" alt="" className="w-4 h-4 shrink-0" />
              {chatOpen ? t(lang, "closeChat") : t(lang, "chatWithErrol").replace("💬 ", "")}
            </button>
          </div>
        </div>

        {panelOpen && (
          <ViewsPanel state={analysis} lang={lang} onClose={() => setPanelOpen(false)} />
        )}

        {chatOpen && (
          <ErrolChat
            article={{
              title: article.title,
              description: article.description,
              source: article.source.name,
              themeLabel: theme.label,
              themeContext: theme.context
            }}
            analysis={analysis.status === "done" ? analysis.data : undefined}
            lang={lang}
          />
        )}
      </div>

      {readerOpen && (
        <ArticleReader
          title={article.title}
          source={article.source.name}
          url={article.url}
          onClose={() => setReaderOpen(false)}
        />
      )}
    </article>
  );
}