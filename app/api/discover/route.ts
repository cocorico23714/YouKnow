import { NextRequest, NextResponse } from "next/server";
import { discoverChat, type ChatMessage } from "@/lib/discoverChat";
import { searchArticles } from "@/lib/newsApi";

export async function POST(req: NextRequest) {
  let body: { messages?: ChatMessage[]; country?: string; replyLangName?: string };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const { messages, country, replyLangName } = body;

  if (!messages || messages.length === 0) {
    return NextResponse.json({ error: "Champ requis manquant : messages." }, { status: 400 });
  }

  try {
    const { reply, searchQuery } = await discoverChat(messages, replyLangName);

    let articles: Awaited<ReturnType<typeof searchArticles>> = [];
    if (searchQuery) {
      try {
        articles = await searchArticles(searchQuery, country);
      } catch {
        // Une recherche qui échoue ne doit pas casser la réponse conversationnelle.
        articles = [];
      }
    }

    return NextResponse.json({ reply, articles });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur inconnue";
    console.error("[api/discover] :", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}