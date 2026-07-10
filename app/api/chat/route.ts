import { NextRequest, NextResponse } from "next/server";
import { chatWithErrol, type ChatMessage } from "@/lib/errolChat";

export async function POST(req: NextRequest) {
  let body: {
    article?: {
      title?: string;
      description?: string;
      source?: string;
      themeLabel?: string;
      themeContext?: string;
      replyLangName?: string;
    };
    analysis?: {
      views?: Array<{ label: string; text: string }>;
      conclusion?: string;
    };
    messages?: ChatMessage[];
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const { article, analysis, messages } = body;

  if (!article?.title || !messages || messages.length === 0) {
    return NextResponse.json(
      { error: "Champs requis manquants : article.title, messages." },
      { status: 400 }
    );
  }

  try {
    const reply = await chatWithErrol(
      {
        title: article.title,
        description: article.description ?? "",
        source: article.source ?? "Source inconnue",
        themeLabel: article.themeLabel ?? "Général",
        themeContext: article.themeContext ?? "",
        views: analysis?.views,
        conclusion: analysis?.conclusion,
        replyLangName: article.replyLangName
      },
      messages
    );
    return NextResponse.json({ reply });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Erreur inconnue";
    console.error("[api/chat] :", message);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
