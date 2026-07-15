"use client";

import { useEffect, useState } from "react";
import type { Article, ThemeId } from "@/lib/types";
import { getTheme } from "@/lib/themes";
import { t, type UILang } from "@/lib/i18n";
import Header from "@/components/Header";
import Hero from "@/components/Hero";
import Sidebar from "@/components/Sidebar";
import NewsCard from "@/components/NewsCard";
import GlobalChat from "@/components/GlobalChat";
import FeedbackButton from "@/components/FeedbackButton";
import MarketTicker from "@/components/MarketTicker";
import EconomicSnapshot from "@/components/economicsnapshot";

type SectionState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "done"; articles: Article[]; totalPages: number };

export default function Home() {
  const [activeTheme, setActiveTheme] = useState<ThemeId>("latest");
  const [searchQuery, setSearchQuery] = useState<string | null>(null);
  const [uiLang, setUiLang] = useState<UILang>("fr");
  const [continent, setContinent] = useState(""); // "" = pas de filtre (défaut)
  const [page, setPage] = useState(1);
  const [state, setState] = useState<SectionState>({ status: "loading" });
  const [themeMeta, setThemeMeta] = useState({
    label: getTheme("latest").label,
    context: getTheme("latest").context
  });

  useEffect(() => {
    setPage(1);
  }, [activeTheme, searchQuery, continent]);

  // Un seul flux : récupération des articles PUIS traduction (si besoin)
  // AVANT de passer l'état à "done" — évite tout flash de contenu périmé.
  // Filtre géographique : uniquement par CONTINENT (pas de pays affiché,
  // voir Header.tsx) — envoyé à Currents comme un code pays représentatif
  // du continent choisi (voir lib/continents.ts), désactivé par défaut.
  useEffect(() => {
    let cancelled = false;
    const theme = getTheme(activeTheme);
    setState({ status: "loading" });
    setThemeMeta({ label: theme.label, context: theme.context });

    async function load() {
      try {
        const continentParam = continent ? `&country=${continent}` : "";
        const url = searchQuery
          ? `/api/news?q=${encodeURIComponent(searchQuery)}${continentParam}&page=${page}`
          : `/api/news?theme=${activeTheme}${continentParam}&page=${page}`;

        const res = await fetch(url);
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Erreur inconnue");

        let articles: Article[] = json.articles;
        let label = theme.label;
        let context = theme.context;

        if (uiLang !== "en") {
          const items = [
            ...(searchQuery ? [] : [theme.label, theme.context]),
            ...articles.flatMap((a) => [a.title, a.description])
          ];
          const tRes = await fetch("/api/translate", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ items, targetLang: uiLang })
          });
          const tJson = await tRes.json();
          const translations: string[] = tJson.translations ?? items;

          let idx = 0;
          if (!searchQuery) {
            label = translations[idx++] ?? theme.label;
            context = translations[idx++] ?? theme.context;
          }
          articles = articles.map((a) => ({
            ...a,
            title: translations[idx++] ?? a.title,
            description: translations[idx++] ?? a.description
          }));
        }

        if (cancelled) return;
        setThemeMeta({ label, context });
        setState({ status: "done", articles, totalPages: json.totalPages ?? 1 });
      } catch (err) {
        if (!cancelled) {
          setState({
            status: "error",
            message: err instanceof Error ? err.message : "Erreur inconnue"
          });
        }
      }
    }

    load();
    return () => {
      cancelled = true;
    };
  }, [activeTheme, searchQuery, page, uiLang, continent]);

  const theme = getTheme(activeTheme);
  const isLatest = !searchQuery && activeTheme === "latest" && page === 1;

  function handleSelectTheme(id: ThemeId) {
    setSearchQuery(null);
    setActiveTheme(id);
  }

  return (
    <main className="min-h-screen bg-paper-soft">
      <Header
        onSearch={setSearchQuery}
        lang={uiLang}
        onLangChange={setUiLang}
        continent={continent}
        onContinentChange={setContinent}
      />

      <GlobalChat lang={uiLang} />
      <FeedbackButton lang={uiLang} />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 flex flex-col md:flex-row gap-6 md:gap-8">
        <Sidebar active={activeTheme} onSelect={handleSelectTheme} lang={uiLang} />

        <div className="flex-1 min-w-0">
          {isLatest && <Hero lang={uiLang} />}

          {searchQuery ? (
            <div className="flex items-center justify-between mb-6">
              <h2 className="font-display text-2xl text-ink">
                {t(uiLang, "searchResultsFor")} « {searchQuery} »
              </h2>
              <button
                onClick={() => setSearchQuery(null)}
                className="text-sm text-accent hover:underline shrink-0 ml-4"
              >
                {t(uiLang, "resetSearch")}
              </button>
            </div>
          ) : (
            <>
              <h2 className="font-display text-2xl text-ink mb-3">{themeMeta.label}</h2>
              <div className="rounded-2xl p-4 mb-6" style={{ backgroundColor: theme.bg + "55" }}>
                <p className="text-sm leading-relaxed" style={{ color: theme.text }}>
                  {themeMeta.context}
                </p>
              </div>

              {activeTheme === "marches-financiers" && <MarketTicker lang={uiLang} />}
              {theme.dataIndicators && theme.dataIndicators.length > 0 && (
                <EconomicSnapshot
                  countryCode={continent || theme.dataCountryDefault || "WLD"}
                  indicatorCodes={theme.dataIndicators}
                  whoIndicatorCodes={theme.whoIndicators}
                  lang={uiLang}
                />
              )}
            </>
          )}

          {state.status === "loading" && (
            <p className="text-sm text-ink-muted animate-pulse">{t(uiLang, "loading")}</p>
          )}

          {state.status === "error" && (
            <div className="border border-red-300 rounded-md p-4 bg-paper">
              <p className="text-sm text-red-800">
                {t(uiLang, "errorLoadNews")} {state.message}
              </p>
              <p className="text-xs text-ink-muted mt-2">{t(uiLang, "errorCheckKey")}</p>
            </div>
          )}

          {state.status === "done" && state.articles.length === 0 && (
            <p className="text-sm text-ink-muted">
              {searchQuery ? t(uiLang, "noArticlesSearch") : t(uiLang, "noArticlesTheme")}
            </p>
          )}

          {state.status === "done" && state.articles.length > 0 && (
            <>
              {/* Cartes plus grandes : 2 colonnes max sur desktop au lieu de
                  4, pour que l'image et le texte de chaque aperçu restent
                  lisibles sans être écrasés. */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
                {state.articles.map((a) => (
                  <NewsCard key={a.id} article={a} lang={uiLang} />
                ))}
              </div>

              {state.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10 flex-wrap">
                  <button
                    onClick={() => setPage((p) => Math.max(1, p - 1))}
                    disabled={page === 1}
                    className="text-sm px-3 py-2 rounded-full border border-line-strong text-ink-secondary disabled:opacity-40 hover:border-accent hover:text-accent transition-colors"
                  >
                    ‹
                  </button>
                  {Array.from({ length: state.totalPages }, (_, i) => i + 1).map((p) => (
                    <button
                      key={p}
                      onClick={() => setPage(p)}
                      className={`text-sm w-9 h-9 rounded-full transition-colors ${
                        p === page
                          ? "bg-accent text-white font-medium"
                          : "border border-line-strong text-ink-secondary hover:border-accent hover:text-accent"
                      }`}
                    >
                      {p}
                    </button>
                  ))}
                  <button
                    onClick={() => setPage((p) => Math.min(state.totalPages, p + 1))}
                    disabled={page === state.totalPages}
                    className="text-sm px-3 py-2 rounded-full border border-line-strong text-ink-secondary disabled:opacity-40 hover:border-accent hover:text-accent transition-colors"
                  >
                    ›
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </main>
  );
}