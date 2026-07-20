import { NextRequest, NextResponse } from "next/server";
import { generateErrolAnalysis } from "@/lib/errolAnalysis";
import { fetchReferences } from "@/lib/newsApi";
import { fetchEconomicIndicators, formatIndicatorsAsText } from "@/lib/providers/worldbank";
import { fetchWhoIndicators } from "@/lib/providers/who";
import { fetchIndexQuotes } from "@/lib/providers/stooq";
import { ISO2_TO_ISO3 } from "@/lib/countryCodes";
import { cacheGet, cacheSet, TTL } from "@/lib/cache";
import { getThemeByIdString } from "@/lib/themes";
import { logScenarios } from "@/lib/scenarios";
import type { ErrolAnalysis } from "@/lib/types";

export async function POST(req: NextRequest) {
  let body: {
    id?: string;
    title?: string;
    description?: string;
    url?: string;
    source?: { name?: string };
    theme?: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const { id, title, description, url, source, theme } = body;

  if (!id || !title) {
    return NextResponse.json(
      { error: "Champs requis manquants : id, title." },
      { status: 400 }
    );
  }

  const cacheKey = `analysis:${id}`;
  const cached = cacheGet<ErrolAnalysis>(cacheKey);
  if (cached) {
    return NextResponse.json({ analysis: cached, cached: true });
  }

  const themeConfig = theme ? getThemeByIdString(theme) : undefined;

  // On combine jusqu'à 3 sources de données réelles pour ancrer l'analyse :
  // World Bank (indicateurs économiques), OMS (santé, si le thème le prévoit
  // et que le pays par défaut est mappable en ISO3), et Stooq (indices
  // boursiers mondiaux, si le thème le prévoit). Chaque échec est silencieux
  // et indépendant — une analyse sans données chiffrées reste utile.
  const contextParts: string[] = [];

  if (themeConfig?.dataIndicators?.length) {
    try {
      const indicators = await fetchEconomicIndicators(
        themeConfig.dataCountryDefault ?? "WLD",
        themeConfig.dataIndicators
      );
      const text = formatIndicatorsAsText(indicators);
      if (text) contextParts.push(`World Bank — ${text}`);
    } catch (err) {
      console.error(`[api/analyze] données World Bank indisponibles pour ${theme} :`, err);
    }
  }

  if (themeConfig?.whoIndicators?.length && themeConfig.dataCountryDefault) {
    const iso3 = ISO2_TO_ISO3[themeConfig.dataCountryDefault];
    if (iso3) {
      try {
        const who = await fetchWhoIndicators(iso3, themeConfig.whoIndicators);
        if (who.length > 0) {
          const text = who.map((w) => `${w.label} (${w.year}) : ${w.value}${w.unit}`).join(" ; ");
          contextParts.push(`OMS — ${text}`);
        }
      } catch (err) {
        console.error(`[api/analyze] données OMS indisponibles pour ${theme} :`, err);
      }
    }
  }

  if (themeConfig?.includeMarketQuotes) {
    try {
      const quotes = await fetchIndexQuotes();
      if (quotes.length > 0) {
        const text = quotes
          .map((q) => `${q.label} : ${q.price.toFixed(2)} (${q.percentChange >= 0 ? "+" : ""}${q.percentChange.toFixed(2)}%)`)
          .join(" ; ");
        contextParts.push(`Indices boursiers mondiaux (Stooq) — ${text}`);
      }
    } catch (err) {
      console.error(`[api/analyze] indices Stooq indisponibles pour ${theme} :`, err);
    }
  }

  const dataContext = contextParts.length > 0 ? contextParts.join(" | ") : undefined;

  try {
    const raw = await generateErrolAnalysis({
      title,
      description: description ?? "",
      source: { name: source?.name ?? "Source inconnue" },
      themeLabel: themeConfig?.label ?? "Général",
      dataContext
    });

    // Une recherche Currents par vue pour obtenir des sources réelles,
    // jamais inventées par le modèle de langage. Les échecs individuels
    // (fetchReferences ne lève jamais) dégradent juste vers une liste vide.
    const referencesPerView = await Promise.all(
      raw.views.map((v) => fetchReferences(v.search_keywords, 2))
    );

    const analysis: ErrolAnalysis = {
      views: raw.views.map((v, i) => ({
        label: v.label,
        mechanism: v.mechanism,
        probableCause: v.probableCause,
        potentialConsequence: v.potentialConsequence,
        references: referencesPerView[i]
      })),
      scenarios: raw.scenarios,
      questions: raw.questions,
      conclusion: raw.conclusion,
      confidence_note: raw.confidence_note,
      generatedAt: new Date().toISOString()
    };

    cacheSet(cacheKey, analysis, TTL.ANALYSIS);

    // Enregistrement pour vérification différée (~60 jours) — voir le
    // registre public et le score de calibration. N'empêche jamais de
    // répondre au lecteur, même si Supabase n'est pas configuré.
    logScenarios({
      articleId: id,
      articleTitle: title,
      articleUrl: url,
      themeId: theme,
      themeLabel: themeConfig?.label,
      scenarios: analysis.scenarios
    }).catch(() => {});

    return NextResponse.json({ analysis, cached: false });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur inconnue";
    console.error(`[api/analyze] id=${id} :`, message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}