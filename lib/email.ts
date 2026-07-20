import { getSupabase } from "./supabase";

// L'envoi d'email (FormSubmit) se fait désormais côté navigateur — voir
// components/FeedbackButton.tsx. Ce fichier ne gère plus que la
// persistance en base, qui reste la vraie garantie que le message n'est
// jamais perdu, indépendamment du succès de l'email.
export async function logFeedback(params: {
  identifiant: string;
  category: string;
  rating?: string;
  message: string;
  pageContext?: string;
  emailSent: boolean;
}): Promise<void> {
  const supabase = getSupabase();
  if (!supabase) return;

  try {
    await supabase.from("feedback_log").insert({
      identifiant: params.identifiant,
      category: params.category,
      rating: params.rating ?? null,
      message: params.message,
      page_context: params.pageContext ?? null,
      email_sent: params.emailSent
    });
  } catch (err) {
    console.error("[logFeedback] échec de sauvegarde en base :", err);
  }
}