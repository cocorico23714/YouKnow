"use client";

import { useState } from "react";
import { t, UI_LANGS, type UILang } from "@/lib/i18n";

export default function Header({
  onSearch,
  lang,
  onLangChange
}: {
  onSearch: (query: string) => void;
  lang: UILang;
  onLangChange: (lang: UILang) => void;
}) {
  const [value, setValue] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (trimmed) onSearch(trimmed);
  }

  return (
    <header className="bg-paper shadow-sm">
      <div className="max-w-7xl mx-auto px-6 py-6 flex flex-col md:flex-row md:items-center gap-4 md:gap-8">
        <div className="flex items-center gap-3 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="" className="h-9 w-9" />
          <div>
            <h1 className="font-display text-2xl text-ink tracking-tight leading-none">YouKnow</h1>
            <p className="text-xs text-ink-muted mt-0.5">{t(lang, "tagline")}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 md:max-w-md">
          <div className="relative">
            <input
              type="search"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={t(lang, "searchPlaceholder")}
              className="w-full text-sm bg-paper-soft border border-line-strong rounded-full pl-4 pr-24 py-2.5 focus:outline-none focus:border-accent"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-sm bg-accent text-white px-4 py-1.5 rounded-full hover:bg-accent/90 transition-colors"
            >
              {t(lang, "searchButton")}
            </button>
          </div>
        </form>

        <div className="flex items-center gap-1 shrink-0 bg-paper-soft border border-line-strong rounded-full p-1">
          {UI_LANGS.map((l) => (
            <button
              key={l.code}
              onClick={() => onLangChange(l.code)}
              className={`text-xs px-3 py-1 rounded-full transition-colors ${
                lang === l.code ? "bg-accent text-white" : "text-ink-secondary hover:text-ink"
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
