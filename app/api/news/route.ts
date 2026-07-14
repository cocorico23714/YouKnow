import { NextRequest, NextResponse } from "next/server";
import { fetchNews, searchArticles } from "@/lib/newsApi";
import { filterRelevantArticles } from "@/lib/relevanceFilter";
import { cacheGet, cacheSet, TTL } from "@/lib/cache";
import { getThemeByIdString } from "@/lib/themes";
import type { Article } from "@/lib/types";

// Il n'existe pas de pagination fiable qui s'aligne proprement entre 6
// fournisseurs différents (chacun a son propre système de pages). À la
// place : on récupère un grand pool d'articles fusionnés/dédupliqués une
// seule fois (voir lib/newsApi.ts, jusqu'à 150), on le met en cache tel
// quel, et la pagination ne fait que découper ce pool déjà prêt en pages
// de 50 — aucun nouvel appel réseau nécessaire pour changer de page.
const PAGE_SIZE = 50;

function paginate(articles: Article[], page: number) {
  const totalArticles = articles.length;
  const totalPages = Math.max(1, Math.ceil(totalArticles / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const start = (safePage - 1) * PAGE_SIZE;
  return {
    articles: articles.slice(start, start + PAGE_SIZE),
    totalPages,
    currentPage: safePage,
    totalArticles
  };
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q")?.trim();
  const country = searchParams.get("country")?.trim().toUpperCase() || undefined;
  const page = parseInt(searchParams.get("page") ?? "1", 10) || 1;

  // Recherche libre : prioritaire sur le thème si présente.
  if (query) {
    const cacheKey = `search:${country ?? "all"}:${query.toLowerCase()}`;
    let articles = cacheGet<Article[]>(cacheKey);
    let cached = true;

    if (!articles) {
      cached = false;
      try {
        articles = await searchArticles(query, country);
        cacheSet(cacheKey, articles, TTL.NEWS);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Erreur inconnue";
        console.error(`[api/news] search="${query}" :`, message);
        return NextResponse.json({ error: message }, { status: 500 });
      }
    }

    return NextResponse.json({ ...paginate(articles, page), cached });
  }

  const themeParam = searchParams.get("theme") ?? "latest";
  const theme = getThemeByIdString(themeParam);

  if (!theme) {
    return NextResponse.json({ error: `Thème inconnu : ${themeParam}` }, { status: 400 });
  }

  const cacheKey = `news:${country ?? "all"}:${theme.id}`;
  let articles = cacheGet<Article[]>(cacheKey);
  let cached = true;

  if (!articles) {
    cached = false;
    try {
      articles = await fetchNews(theme, country);
      // La recherche booléenne seule laisse parfois passer du bruit ; les
      // catégories natives de Currents sont déjà fiables et n'ont pas besoin
      // de ce filtre supplémentaire.
      if (theme.fetch.kind === "search") {
        articles = await filterRelevantArticles(theme.label, theme.context, articles);
      }
      cacheSet(cacheKey, articles, TTL.NEWS);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      console.error(`[api/news] theme=${theme.id} :`, message);
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  return NextResponse.json({ ...paginate(articles, page), cached });
}