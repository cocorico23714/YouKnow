import { NextRequest, NextResponse } from "next/server";
import { translateBatch } from "@/lib/translate";
import { cacheGet, cacheSet, TTL } from "@/lib/cache";

function hashItems(items: string[]): string {
  let hash = 0;
  const joined = items.join("|||");
  for (let i = 0; i < joined.length; i++) {
    hash = (hash << 5) - hash + joined.charCodeAt(i);
    hash |= 0;
  }
  return Math.abs(hash).toString(36);
}

export async function POST(req: NextRequest) {
  let body: { items?: string[]; targetLang?: string };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const { items, targetLang } = body;

  if (!Array.isArray(items) || !targetLang) {
    return NextResponse.json(
      { error: "Champs requis manquants : items, targetLang." },
      { status: 400 }
    );
  }

  // Remarque : ce endpoint traduit toujours vers targetLang, sans supposer
  // de langue source — les articles (anglais) et les métadonnées de thème
  // (français) n'ont pas la même langue d'origine. C'est à l'appelant de ne
  // pas appeler ce endpoint quand la langue cible correspond déjà à la
  // langue source du contenu (voir app/page.tsx et components/Sidebar.tsx).

  const cacheKey = `translate:${targetLang}:${hashItems(items)}`;
  const cached = cacheGet<string[]>(cacheKey);
  if (cached) {
    return NextResponse.json({ translations: cached, cached: true });
  }

  try {
    const translations = await translateBatch(items, targetLang);
    cacheSet(cacheKey, translations, TTL.ANALYSIS);
    return NextResponse.json({ translations, cached: false });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur inconnue";
    console.error("[api/translate] :", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
