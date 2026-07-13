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
        <img
          src={article.image}
          alt=""
          className="w-full aspect-video object-cover"
        />
      )}

      <div className="p-5 flex flex-col flex-1">
        <span
          className="inline-block text-xs font-medium px-3 py-1 rounded-full mb-3 w-fit tracking-wide"
          style={{ backgroundColor: theme.bg, color: theme.text }}
        >
          {theme.label}
        </span>

        <p className="text-sm text-ink-secondary mb-1.5">
          {article.source.name} · <span className="font-feature-tnum">{timeAgo(article.publishedAt)}</span>
        </p>

        <h2
          className={`font-display font-medium text-ink leading-snug mb-2 ${
            featured ? "text-2xl" : "text-lg"
          }`}
        >
          {article.title}
        </h2>

        {article.description && (
          <p className="text-[15px] text-ink-secondary leading-relaxed mb-4">
            {article.description}
          </p>
        )}

        <button
          onClick={() => setReaderOpen(true)}
          className="inline-flex items-center gap-2 text-sm bg-ink text-paper px-4 py-2 rounded-full hover:bg-ink/85 transition-colors w-fit"
        >
          {t(lang, "readArticle")}
        </button>

        <button
          onClick={handleToggleViews}
          className="block mt-3 text-sm text-accent hover:underline text-left"
        >
          {analysis.status === "idle"
            ? t(lang, "viewExplanations")
            : panelOpen
            ? t(lang, "hideExplanations")
            : t(lang, "reviewExplanations")}
        </button>

        {panelOpen && (
          <ViewsPanel state={analysis} lang={lang} onClose={() => setPanelOpen(false)} />
        )}

        <button
          onClick={() => setChatOpen((v) => !v)}
          className="flex items-center gap-1.5 mt-3 text-sm text-accent hover:underline text-left"
        >
          {!chatOpen && (
            // eslint-disable-next-line @next/next/no-img-element
            <img src="/errol-icon.svg" alt="" className="w-4 h-4" />
          )}
          {chatOpen ? t(lang, "closeChat") : t(lang, "chatWithErrol").replace("💬 ", "")}
        </button>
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