import { NextRequest, NextResponse } from "next/server";
import { sendFeedbackEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  let body: { message?: string; category?: string; rating?: string; pageContext?: string };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const { message, category, rating, pageContext } = body;

  if (!message || message.trim().length === 0) {
    return NextResponse.json({ error: "Le message ne peut pas être vide." }, { status: 400 });
  }
  if (!category) {
    return NextResponse.json({ error: "Une catégorie est requise." }, { status: 400 });
  }

  try {
    const { identifiant } = await sendFeedbackEmail({
      message: message.trim(),
      category,
      rating,
      pageContext
    });
    return NextResponse.json({ success: true, identifiant });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Erreur inconnue";
    console.error("[api/feedback] :", errorMessage);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}