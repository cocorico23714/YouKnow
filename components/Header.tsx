"use client";

import { useState } from "react";
import { t, UI_LANGS, type UILang } from "@/lib/i18n";
import { CONTINENTS } from "@/lib/continents";

export default function Header({
  onSearch,
  lang,
  onLangChange,
  continent,
  onContinentChange
}: {
  onSearch: (query: string) => void;
  lang: UILang;
  onLangChange: (lang: UILang) => void;
  continent: string;
  onContinentChange: (continent: string) => void;
}) {
  const [value, setValue] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = value.trim();
    if (trimmed) onSearch(trimmed);
  }

  return (
    <header className="bg-paper shadow-sm sticky top-0 z-30">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-5 flex flex-col md:flex-row md:items-center gap-3 md:gap-6 flex-wrap">
        <div className="flex items-center gap-3 shrink-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="YouKnow" className="h-10 w-10" />
          <div>
            <h1 className="font-display text-[22px] text-ink tracking-tight leading-none">YouKnow</h1>
            <p className="text-[11px] text-ink-muted mt-1">{t(lang, "tagline")}</p>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 min-w-[200px] md:max-w-md">
          <div className="relative">
            <input
              type="search"
              value={value}
              onChange={(e) => setValue(e.target.value)}
              placeholder={t(lang, "searchPlaceholder")}
              className="w-full text-sm bg-paper-soft border border-line-strong rounded-full pl-4 pr-20 sm:pr-24 py-2.5 focus:outline-none focus:border-accent"
            />
            <button
              type="submit"
              className="absolute right-1.5 top-1/2 -translate-y-1/2 text-sm bg-accent text-white px-3 sm:px-4 py-1.5 rounded-full hover:bg-accent/90 transition-colors"
            >
              {t(lang, "searchButton")}
            </button>
          </div>
        </form>

        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <select
            value={continent}
            onChange={(e) => onContinentChange(e.target.value)}
            className="text-xs bg-paper-soft border border-line-strong rounded-full px-3 py-2 focus:outline-none focus:border-accent max-w-[150px]"
            aria-label={t(lang, "continentLabel")}
          >
            {CONTINENTS.map((c) => (
              <option key={c.code} value={c.code}>
                {c.code === "" ? t(lang, "continentAll") : c.label}
              </option>
            ))}
          </select>

          <div className="flex items-center gap-1 bg-paper-soft border border-line-strong rounded-full px-1">
            <select
              value={lang}
              onChange={(e) => onLangChange(e.target.value as UILang)}
              className="text-xs bg-transparent px-2 py-2 focus:outline-none"
              aria-label="Langue"
            >
              {UI_LANGS.map((l) => (
                <option key={l.code} value={l.code}>
                  {l.label}
                </option>
              ))}
            </select>
          </div>

          <a
            href="/registre"
            className="text-xs text-ink-secondary hover:text-accent transition-colors whitespace-nowrap"
          >
            Registre des scénarios
          </a>
        </div>
      </div>
    </header>
  );
}