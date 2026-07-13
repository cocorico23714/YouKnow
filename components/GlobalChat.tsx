"use client";

import { useState } from "react";
import type { Article } from "@/lib/types";
import { t, type UILang } from "@/lib/i18n";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  articles?: Article[];
}

const LANG_NAMES: Record<UILang, string> = {
  fr: "français",
  en: "anglais",
  de: "allemand",
  zh: "chinois (mandarin)",
  it: "italien",
  es: "espagnol"
};

export default function GlobalChat({ lang, country }: { lang: UILang; country: string }) {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const question = input.trim();
    if (!question || loading) return;

    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: question }];
    setMessages(nextMessages);
    setInput("");
    setLoading(true);

    try {
      const res = await fetch("/api/discover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages: nextMessages.map((m) => ({ role: m.role, content: m.content })),
          country: country || undefined,
          replyLangName: LANG_NAMES[lang]
        })
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Erreur inconnue");
      setMessages((prev) => [
        ...prev,
        { role: "assistant", content: json.reply, articles: json.articles }
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: `Erreur : ${err instanceof Error ? err.message : "inconnue"}`
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 right-5 z-40 bg-accent text-white w-14 h-14 rounded-full shadow-lg hover:bg-accent/90 transition-colors flex items-center justify-center"
        aria-label={t(lang, "discoverButton")}
      >
        {open ? (
          <span className="text-xl">✕</span>
        ) : (
          // eslint-disable-next-line @next/next/no-img-element
          <img src="/errol-icon.svg" alt="" className="w-8 h-8" />
        )}
      </button>

      {open && (
        <div className="fixed bottom-20 right-5 z-40 w-[90vw] max-w-sm sm:w-96 bg-paper rounded-2xl shadow-xl border border-line/60 flex flex-col max-h-[70vh]">
          <div className="px-4 py-3 border-b border-line flex items-center gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/errol-icon.svg" alt="" className="w-6 h-6 shrink-0" />
            <div>
              <p className="text-sm font-medium text-ink">{t(lang, "discoverTitle")}</p>
              <p className="text-xs text-ink-muted mt-0.5">{t(lang, "discoverHint")}</p>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3 min-h-[200px]">
            {messages.length === 0 && (
              <p className="text-sm text-ink-muted italic">{t(lang, "discoverEmptyHint")}</p>
            )}
            {messages.map((m, i) => (
              <div key={i}>
                <div className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}>
                  <div
                    className={`max-w-[85%] text-sm rounded-lg px-3 py-2 leading-relaxed ${
                      m.role === "user"
                        ? "bg-accent text-white"
                        : "bg-paper-soft border border-line text-ink"
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
                {m.articles && m.articles.length > 0 && (
                  <div className="mt-2 space-y-1.5">
                    <p className="text-[11px] uppercase tracking-wider text-ink-muted">
                      {t(lang, "discoverFoundArticles")}
                    </p>
                    {m.articles.slice(0, 6).map((a) => (
                      <a
                        key={a.id}
                        href={a.url}
                        target="_blank"
                        rel="noreferrer"
                        className="block text-sm text-accent hover:underline leading-snug"
                      >
                        {a.title}
                      </a>
                    ))}
                  </div>
                )}
                {m.articles && m.articles.length === 0 && (
                  <p className="mt-1 text-xs text-ink-muted italic">
                    {t(lang, "noArticlesFound")}
                  </p>
                )}
              </div>
            ))}
            {loading && (
              <p className="text-sm text-ink-muted animate-pulse">{t(lang, "chatThinking")}</p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex items-center gap-2 p-3 border-t border-line">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t(lang, "discoverPlaceholder")}
              className="flex-1 text-sm bg-paper-soft border border-line-strong rounded-md px-3 py-2 focus:outline-none focus:border-accent"
            />
            <button
              type="submit"
              disabled={loading}
              className="text-sm bg-accent text-white px-4 py-2 rounded-md hover:bg-accent/90 transition-colors disabled:opacity-50 shrink-0"
            >
              {t(lang, "chatSend")}
            </button>
          </form>
        </div>
      )}
    </>
  );
}