"use client";

import { useState } from "react";
import type { Article, ErrolAnalysis } from "@/lib/types";
import { getTheme } from "@/lib/themes";
import { t, type UILang } from "@/lib/i18n";
import ViewsPanel from "./ViewsPanel";
import ArticleReader from "./ArticleReader";
import ErrolChat from "./ErrolChat";
import Modal from "./Modal";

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

// Toutes les cartes sont carrées et de même taille, sur tous les thèmes —
// la mise en page ne varie plus selon "featured" : uniformité avant tout.
export default function NewsCard({ article, lang }: { article: Article; lang: UILang }) {
  const [analysis, setAnalysis] = useState<AnalysisState>({ status: "idle" });
  const [viewsOpen, setViewsOpen] = useState(false);
  const [readerOpen, setReaderOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const theme = getTheme(article.theme);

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
          url: article.url,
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

  function handleOpenViews() {
    setViewsOpen(true);
    if (analysis.status === "idle") runAnalysis();
  }

  return (
    <>
      <article className="aspect-square flex flex-col rounded-2xl overflow-hidden border border-line/60 bg-paper shadow-sm hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200">
        <div className="relative h-[42%] shrink-0 bg-paper-soft">
          {article.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={article.image} alt="" className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.svg" alt="" className="w-8 h-8 opacity-25" />
            </div>
          )}
          <span
            className="absolute top-2 left-2 text-[10px] font-medium px-2.5 py-1 rounded-full backdrop-blur-sm"
            style={{ backgroundColor: theme.bg + "E6", color: theme.text }}
          >
            {theme.label}
          </span>
        </div>

        <div className="flex-1 min-h-0 p-3.5 flex flex-col">
          <p className="text-[11px] text-ink-muted mb-1.5 flex items-center gap-1.5">
            <span className="truncate">{article.source.name}</span>
            <span className="shrink-0">·</span>
            <span className="shrink-0 font-feature-tnum">{timeAgo(article.publishedAt)}</span>
          </p>

          <h2 className="font-display text-[15px] font-medium text-ink leading-snug line-clamp-2 mb-1.5">
            {article.title}
          </h2>

          {article.description && (
            <p className="text-[12.5px] text-ink-secondary leading-relaxed line-clamp-2 flex-1">
              {article.description}
            </p>
          )}

          <div className="mt-auto pt-2.5 border-t border-line/60 flex items-center justify-between">
            <button
              onClick={() => setReaderOpen(true)}
              title={t(lang, "readArticle")}
              className="w-8 h-8 rounded-full bg-ink text-paper flex items-center justify-center hover:bg-ink/85 transition-colors"
            >
              <svg viewBox="0 0 20 20" className="w-3.5 h-3.5" fill="none">
                <path d="M4 5h9M4 9h12M4 13h7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>

            <button
              onClick={handleOpenViews}
              title={t(lang, "viewExplanations")}
              className="w-8 h-8 rounded-full border border-line-strong text-ink-secondary flex items-center justify-center hover:border-accent hover:text-accent transition-colors"
            >
              <svg viewBox="0 0 20 20" className="w-3.5 h-3.5" fill="none">
                <circle cx="8.5" cy="8.5" r="5.5" stroke="currentColor" strokeWidth="1.6" />
                <line x1="12.7" y1="12.7" x2="17" y2="17" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              </svg>
            </button>

            <button
              onClick={() => setChatOpen(true)}
              title={t(lang, "chatWithErrol").replace("💬 ", "")}
              className="w-8 h-8 rounded-full border border-line-strong flex items-center justify-center hover:border-accent transition-colors"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/errol-icon.svg" alt="" className="w-4 h-4" />
            </button>
          </div>
        </div>
      </article>

      {readerOpen && (
        <ArticleReader
          title={article.title}
          source={article.source.name}
          url={article.url}
          onClose={() => setReaderOpen(false)}
        />
      )}

      {viewsOpen && (
        <Modal title={article.title} onClose={() => setViewsOpen(false)}>
          <ViewsPanel state={analysis} lang={lang} onClose={() => setViewsOpen(false)} />
        </Modal>
      )}

      {chatOpen && (
        <Modal title={t(lang, "chatWithErrol").replace("💬 ", "")} onClose={() => setChatOpen(false)}>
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
        </Modal>
      )}
    </>
  );
}