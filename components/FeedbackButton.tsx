"use client";

import { useState } from "react";
import { t, type UILang } from "@/lib/i18n";

const CATEGORIES = [
  "Design et interface",
  "Pertinence des articles",
  "Analyses IA (Errol)",
  "Chat / Assistant",
  "Bug technique",
  "Suggestion de fonctionnalité",
  "Autre"
];

export default function FeedbackButton({ lang }: { lang: UILang }) {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [rating, setRating] = useState<"positif" | "négatif" | "">("");
  const [status, setStatus] = useState<"idle" | "sending" | "success" | "error">("idle");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!message.trim()) return;
    setStatus("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message,
          category,
          rating: rating || undefined,
          pageContext: typeof window !== "undefined" ? window.location.href : undefined
        })
      });
      if (!res.ok) throw new Error();
      setStatus("success");
      setMessage("");
      setRating("");
    } catch {
      setStatus("error");
    }
  }

  return (
    <>
      <button
        onClick={() => setOpen((v) => !v)}
        className="fixed bottom-5 left-5 z-40 bg-paper border border-line-strong text-ink-secondary text-sm px-4 py-2.5 rounded-full shadow-md hover:text-accent hover:border-accent transition-colors"
      >
        {open ? "✕" : t(lang, "feedbackButton")}
      </button>

      {open && (
        <div className="fixed bottom-20 left-5 z-40 w-[90vw] max-w-sm bg-paper rounded-2xl shadow-xl border border-line/60 p-5">
          <p className="text-sm font-medium text-ink mb-1">{t(lang, "feedbackTitle")}</p>
          <p className="text-xs text-ink-muted mb-4">{t(lang, "feedbackHint")}</p>

          {status === "success" ? (
            <p className="text-sm text-emerald-700">{t(lang, "feedbackSuccess")}</p>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3">
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full text-sm bg-paper-soft border border-line-strong rounded-md px-3 py-2 focus:outline-none focus:border-accent"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setRating("positif")}
                  className={`text-sm px-3 py-1.5 rounded-full border transition-colors ${
                    rating === "positif"
                      ? "bg-emerald-50 border-emerald-300 text-emerald-800"
                      : "border-line-strong text-ink-secondary"
                  }`}
                >
                  👍
                </button>
                <button
                  type="button"
                  onClick={() => setRating("négatif")}
                  className={`text-sm px-3 py-1.5 rounded-full border transition-colors ${
                    rating === "négatif"
                      ? "bg-red-50 border-red-300 text-red-800"
                      : "border-line-strong text-ink-secondary"
                  }`}
                >
                  👎
                </button>
              </div>

              <textarea
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder={t(lang, "feedbackPlaceholder")}
                rows={4}
                className="w-full text-sm bg-paper-soft border border-line-strong rounded-md px-3 py-2 focus:outline-none focus:border-accent resize-none"
              />

              {status === "error" && (
                <p className="text-xs text-red-700">{t(lang, "feedbackError")}</p>
              )}

              <button
                type="submit"
                disabled={status === "sending" || !message.trim()}
                className="w-full text-sm bg-accent text-white px-4 py-2 rounded-full hover:bg-accent/90 transition-colors disabled:opacity-50"
              >
                {t(lang, "feedbackSend")}
              </button>
            </form>
          )}
        </div>
      )}
    </>
  );
}