import { NextRequest, NextResponse } from "next/server";
import { fetchNews, searchArticles } from "@/lib/newsApi";
import { filterRelevantArticles } from "@/lib/relevanceFilter";
import { cacheGet, cacheSet, TTL } from "@/lib/cache";
import { getThemeByIdString } from "@/lib/themes";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const query = searchParams.get("q")?.trim();
  const country = searchParams.get("country")?.trim().toUpperCase() || undefined;

  // Recherche libre : prioritaire sur le thème si présente.
  if (query) {
    const cacheKey = `search:${country ?? "all"}:${query.toLowerCase()}`;
    const cached = cacheGet<Awaited<ReturnType<typeof searchArticles>>>(cacheKey);
    if (cached) {
      return NextResponse.json({ articles: cached, cached: true });
    }

    try {
      const articles = await searchArticles(query, country);
      cacheSet(cacheKey, articles, TTL.NEWS);
      return NextResponse.json({ articles, cached: false });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erreur inconnue";
      console.error(`[api/news] search="${query}" :`, message);
      return NextResponse.json({ error: message }, { status: 500 });
    }
  }

  const themeParam = searchParams.get("theme") ?? "latest";
  const theme = getThemeByIdString(themeParam);

  if (!theme) {
    return NextResponse.json({ error: `Thème inconnu : ${themeParam}` }, { status: 400 });
  }

  const cacheKey = `news:${country ?? "all"}:${theme.id}`;
  const cached = cacheGet<Awaited<ReturnType<typeof fetchNews>>>(cacheKey);
  if (cached) {
    return NextResponse.json({ articles: cached, cached: true });
  }

  try {
    let articles = await fetchNews(theme, country);
    // La recherche booléenne seule laisse parfois passer du bruit ; les
    // catégories natives de Currents sont déjà fiables et n'ont pas besoin
    // de ce filtre supplémentaire.
    if (theme.fetch.kind === "search") {
      articles = await filterRelevantArticles(theme.label, theme.context, articles);
    }
    cacheSet(cacheKey, articles, TTL.NEWS);
    return NextResponse.json({ articles, cached: false });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur inconnue";
    console.error(`[api/news] theme=${theme.id} :`, message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}