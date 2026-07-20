import { NextRequest, NextResponse } from "next/server";
import { logFeedback } from "@/lib/email";

// L'envoi d'email se fait maintenant CÔTÉ NAVIGATEUR (voir
// components/FeedbackButton.tsx) — FormSubmit et services similaires
// exigent un vrai contexte navigateur pour fonctionner de façon fiable.
// Cette route ne fait plus que la sauvegarde garantie en base.
export async function POST(req: NextRequest) {
  let body: {
    identifiant?: string;
    message?: string;
    category?: string;
    rating?: string;
    pageContext?: string;
    emailSent?: boolean;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Corps de requête invalide." }, { status: 400 });
  }

  const { identifiant, message, category, rating, pageContext, emailSent } = body;

  if (!message || message.trim().length === 0) {
    return NextResponse.json({ error: "Le message ne peut pas être vide." }, { status: 400 });
  }
  if (!category) {
    return NextResponse.json({ error: "Une catégorie est requise." }, { status: 400 });
  }

  if (!emailSent) {
    console.error(`[api/feedback] email non envoyé côté navigateur (id=${identifiant ?? "?"})`);
  }

  await logFeedback({
    identifiant: identifiant ?? Math.random().toString(36).slice(2, 8).toUpperCase(),
    category,
    rating,
    message: message.trim(),
    pageContext,
    emailSent: emailSent ?? false
  });

  return NextResponse.json({ success: true });
}