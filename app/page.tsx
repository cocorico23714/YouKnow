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
  | { status: "done"; articles: Article[]; totalPages: number; totalArticles: number };

export default function Home() {
  const [activeTheme, setActiveTheme] = useState<ThemeId>("latest");
  const [searchQuery, setSearchQuery] = useState<string | null>(null);
  const [uiLang, setUiLang] = useState<UILang>("fr");
  const [country, setCountry] = useState("");
  const [page, setPage] = useState(1);
  const [state, setState] = useState<SectionState>({ status: "loading" });

  // Remet à la page 1 dès que le thème, la recherche ou le pays changent.
  useEffect(() => {
    setPage(1);
  }, [activeTheme, searchQuery, country]);

  // Les articles sont TOUJOURS récupérés en anglais (voir lib/newsApi.ts) :
  // l'information ne change jamais selon la langue choisie ici. La
  // pagination ne déclenche pas de nouvel appel réseau côté fournisseurs :
  // le pool complet (jusqu'à 150 articles) est mis en cache une fois, et
  // chaque page n'en découpe qu'une tranche de 50 (voir app/api/news/route.ts).
  useEffect(() => {
    let cancelled = false;
    setState({ status: "loading" });

    const countryParam = country ? `&country=${country}` : "";
    const url = searchQuery
      ? `/api/news?q=${encodeURIComponent(searchQuery)}${countryParam}&page=${page}`
      : `/api/news?theme=${activeTheme}${countryParam}&page=${page}`;

    fetch(url)
      .then(async (res) => {
        const json = await res.json();
        if (!res.ok) throw new Error(json.error ?? "Erreur inconnue");
        if (!cancelled) {
          setState({
            status: "done",
            articles: json.articles,
            totalPages: json.totalPages ?? 1,
            totalArticles: json.totalArticles ?? json.articles.length
          });
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setState({
            status: "error",
            message: err instanceof Error ? err.message : "Erreur inconnue"
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [activeTheme, searchQuery, country, page]);

  const theme = getTheme(activeTheme);
  const isLatest = !searchQuery && activeTheme === "latest" && page === 1;

  // Les métadonnées de thème (lib/themes.ts) sont écrites en français.
  // Traduites uniquement quand uiLang === "en" ; jamais d'appel réseau sinon.
  const [displayTheme, setDisplayTheme] = useState({ label: theme.label, context: theme.context });
  useEffect(() => {
    if (uiLang === "fr") {
      setDisplayTheme({ label: theme.label, context: theme.context });
      return;
    }
    let cancelled = false;
    fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items: [theme.label, theme.context], targetLang: uiLang })
    })
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        const tr: string[] = json.translations ?? [theme.label, theme.context];
        setDisplayTheme({ label: tr[0] ?? theme.label, context: tr[1] ?? theme.context });
      })
      .catch(() => {
        if (!cancelled) setDisplayTheme({ label: theme.label, context: theme.context });
      });
    return () => {
      cancelled = true;
    };
  }, [activeTheme, uiLang]);

  // Traduction d'affichage uniquement : les articles (source anglaise) sont
  // traduits quand uiLang === "fr". Ne s'exécute jamais quand uiLang === "en"
  // puisque le contenu est déjà dans cette langue — aucun appel réseau inutile.
  const [displayArticles, setDisplayArticles] = useState<Article[]>([]);
  useEffect(() => {
    if (state.status !== "done") return;
    if (uiLang === "en") {
      setDisplayArticles(state.articles);
      return;
    }
    let cancelled = false;
    const items = state.articles.flatMap((a) => [a.title, a.description]);
    fetch("/api/translate", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ items, targetLang: uiLang })
    })
      .then((r) => r.json())
      .then((json) => {
        if (cancelled) return;
        const translations: string[] = json.translations ?? items;
        const translated = state.articles.map((a, i) => ({
          ...a,
          title: translations[i * 2] ?? a.title,
          description: translations[i * 2 + 1] ?? a.description
        }));
        setDisplayArticles(translated);
      })
      .catch(() => {
        if (!cancelled) setDisplayArticles(state.articles);
      });
    return () => {
      cancelled = true;
    };
  }, [state, uiLang]);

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
        country={country}
        onCountryChange={setCountry}
      />

      <GlobalChat lang={uiLang} country={country} />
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
              <h2 className="font-display text-2xl text-ink mb-3">{displayTheme.label}</h2>
              <div className="rounded-2xl p-4 mb-6" style={{ backgroundColor: theme.bg + "55" }}>
                <p className="text-sm leading-relaxed" style={{ color: theme.text }}>
                  {displayTheme.context}
                </p>
              </div>

              {activeTheme === "marches-financiers" && <MarketTicker lang={uiLang} />}
              {theme.dataIndicators && theme.dataIndicators.length > 0 && (
                <EconomicSnapshot
                  countryCode={
                    activeTheme === "economie-mondiale"
                      ? country || theme.dataCountryDefault || "WLD"
                      : theme.dataCountryDefault || "WLD"
                  }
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

          {state.status === "done" && displayArticles.length === 0 && (
            <p className="text-sm text-ink-muted">
              {searchQuery ? t(uiLang, "noArticlesSearch") : t(uiLang, "noArticlesTheme")}
            </p>
          )}

          {state.status === "done" && displayArticles.length > 0 && (
            <>
              {isLatest ? (
                <div className="space-y-8">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="md:col-span-2">
                      <NewsCard article={displayArticles[0]} featured lang={uiLang} />
                    </div>
                    <div className="flex flex-col gap-5">
                      {displayArticles.slice(1, 3).map((a) => (
                        <NewsCard key={a.id} article={a} lang={uiLang} />
                      ))}
                    </div>
                  </div>

                  {displayArticles.length > 3 && (
                    <div>
                      <p className="text-xs uppercase tracking-wider text-ink-muted mb-3">
                        {t(uiLang, "moreNews")}
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                        {displayArticles.slice(3).map((a) => (
                          <NewsCard key={a.id} article={a} lang={uiLang} />
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {displayArticles.map((a) => (
                    <NewsCard key={a.id} article={a} lang={uiLang} />
                  ))}
                </div>
              )}

              {state.totalPages > 1 && (
                <div className="flex items-center justify-center gap-2 mt-10">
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