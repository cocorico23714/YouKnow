"use client";

import { useState } from "react";
import type { ErrolAnalysis } from "@/lib/types";
import { t, type UILang } from "@/lib/i18n";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
}

interface ErrolChatProps {
  article: {
    title: string;
    description: string;
    source: string;
    themeLabel: string;
    themeContext: string;
  };
  analysis?: ErrolAnalysis;
  lang: UILang;
}

const LANG_NAMES: Record<UILang, string> = {
  fr: "français",
  en: "anglais",
  de: "allemand",
  zh: "chinois (mandarin)",
  it: "italien",
  es: "espagnol"
};

export default function ErrolChat({ article, analysis, lang }: ErrolChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: question }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);
    setError(null);

    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          article: { ...article, replyLangName: LANG_NAMES[lang] },
          analysis: analysis
            ? {
                views: analysis.views.map((v) => ({
                  label: v.label,
                  text: `${v.mechanism} ${v.probableCause} ${v.potentialConsequence}`
                })),
                conclusion: analysis.conclusion
              }
            : undefined,
          messages: nextMessages
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur inconnue");
      setMessages((prev) => [...prev, { role: "assistant", content: json.reply }]);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Erreur inconnue");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mt-4 border border-line rounded-xl bg-paper-soft overflow-hidden">
      <div className="px-4 py-2.5 border-b border-line bg-paper flex items-center gap-2">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/errol-icon.svg" alt="" className="w-5 h-5 shrink-0" />
        <div>
          <p className="text-sm font-medium text-ink">{t(lang, "chatWithErrol").replace("💬 ", "")}</p>
          <p className="text-xs text-ink-muted">{t(lang, "chatHint")}</p>
        </div>
      </div>

      <div className="max-h-72 overflow-y-auto px-4 py-3 space-y-3">
        {messages.length === 0 && (
          <p className="text-sm text-ink-muted italic">{t(lang, "chatEmptyHint")}</p>
        )}
        {messages.map((m, i) => (
          <div key={i} className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
            <div
              className={`max-w-[85%] text-sm rounded-lg px-3 py-2 leading-relaxed ${
                m.role === "user"
                  ? "bg-accent text-white"
                  : "bg-paper border border-line text-ink"
              }`}
            >
              {m.content}
            </div>
          </div>
        ))}
        {loading && (
          <p className="text-sm text-ink-muted animate-pulse">{t(lang, "chatThinking")}</p>
        )}
        {error && <p className="text-sm text-red-700">Erreur : {error}</p>}
      </div>

      <form onSubmit={handleSubmit} className="flex items-center gap-2 p-3 border-t border-line">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t(lang, "chatPlaceholder")}
          className="flex-1 text-sm bg-paper border border-line-strong rounded-md px-3 py-2 focus:outline-none focus:border-accent"
        />
        <button
          type="submit"
          disabled={loading}
          className="text-sm bg-accent text-white px-4 py-2 rounded-md hover:bg-accent/90 transition-colors disabled:opacity-50"
        >
          {t(lang, "chatSend")}
        </button>
      </form>
    </div>
  );
}