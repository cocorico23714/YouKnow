-- ============================================================
-- YouKnow — schéma de base de données
-- ============================================================
-- À exécuter UNE FOIS dans Supabase : Dashboard → SQL Editor → New query
-- → colle tout ce fichier → Run.
-- ============================================================

-- Registre des scénarios générés par Errol, pour vérification différée.
create table if not exists scenarios (
  id uuid primary key default gen_random_uuid(),
  article_id text not null,
  article_title text not null,
  article_url text,
  theme_id text,
  theme_label text,
  label text not null,
  probability text not null, -- "Élevée" | "Modérée" | "Faible mais à surveiller"
  scenario_text text not null,
  search_keywords text, -- utilisé pour retrouver des articles au moment de la vérification
  created_at timestamptz not null default now(),
  verify_after timestamptz not null, -- date à partir de laquelle la vérification peut avoir lieu
  verified_at timestamptz,
  verdict text, -- "réalisé" | "non réalisé" | "incertain" | null (pas encore vérifié)
  verdict_reasoning text
);

create index if not exists scenarios_pending_idx
  on scenarios (verify_after)
  where verdict is null;

-- Synthèses hebdomadaires générées automatiquement.
create table if not exists weekly_syntheses (
  id uuid primary key default gen_random_uuid(),
  week_start date not null unique,
  content text not null,
  themes_covered text[],
  created_at timestamptz not null default now()
);

-- Sujets suivis par un lecteur (identifiant anonyme stocké côté navigateur,
-- pas de compte / mot de passe).
create table if not exists followed_topics (
  id uuid primary key default gen_random_uuid(),
  reader_id text not null,
  topic_label text not null,
  search_query text not null,
  created_at timestamptz not null default now()
);

create index if not exists followed_topics_reader_idx on followed_topics (reader_id);

-- Journal de tous les messages de feedback — persisté indépendamment du
-- succès ou non de l'envoi par email, pour ne jamais perdre un message.
create table if not exists feedback_log (
  id uuid primary key default gen_random_uuid(),
  identifiant text not null,
  category text not null,
  rating text,
  message text not null,
  page_context text,
  email_sent boolean not null default false,
  created_at timestamptz not null default now()
);

-- Row Level Security : activé par précaution, mais toutes les opérations de
-- l'application passent par la clé "service role" côté serveur (jamais
-- exposée au navigateur), qui contourne RLS — donc pas de policy nécessaire
-- pour que le site fonctionne. Ça bloque simplement tout accès direct
-- depuis le navigateur avec une clé publique, si jamais une était utilisée
-- par erreur.
alter table scenarios enable row level security;
alter table weekly_syntheses enable row level security;
alter table followed_topics enable row level security;
alter table feedback_log enable row level security;