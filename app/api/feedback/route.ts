import { NextRequest, NextResponse } from "next/server";
import { sendFeedbackEmail } from "@/lib/email";

export async function POST(req: NextRequest) {
  let body: { message?: string; rating?: string; pageContext?: string };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const { message, rating, pageContext } = body;

  if (!message || message.trim().length === 0) {
    return NextResponse.json({ error: "Le message ne peut pas être vide." }, { status: 400 });
  }

  try {
    await sendFeedbackEmail({ message: message.trim(), rating, pageContext });
    return NextResponse.json({ success: true });
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : "Erreur inconnue";
    console.error("[api/feedback] :", errorMessage);
    return NextResponse.json({ error: errorMessage }, { status: 500 });
  }
}