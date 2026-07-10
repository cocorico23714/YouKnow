# YouKnow — l'information, l'analyse détaillée, la connaissance

Portail d'intelligence économique et de veille organisé en **40 thèmes**
regroupés par domaine (Marchés & finance, Économie, Entreprise & stratégie,
Technologie & sécurité, Industries, Société & politique, Sport), navigables
depuis une barre latérale. Chaque article peut générer des **vues
explicatives adaptées à son sujet**, chacune appuyée par de **vraies
références retrouvées automatiquement** (jamais inventées par l'IA) — le
tout toujours présenté comme des hypothèses à vérifier, jamais comme des
faits établis. Chaque article s'ouvre dans un **lecteur intégré** sur le
site plutôt que de rediriger directement.

## Stack

- **Next.js 14** (App Router)
- **Tailwind CSS**
- **Currents API** — actualités (gratuit, ~1000 requêtes/jour). Quelques
  thèmes utilisent ses catégories natives ; la plupart passent par une
  recherche booléenne via le paramètre `query` (AND/OR/NOT/parenthèses —
  volontairement pas `keywords`, qui ne fait qu'une recherche de termes
  simple sans interpréter le OR).
- **Groq (Llama 3.3 70B)** — génère les vues explicatives, les mots-clés de
  recherche pour les références, et alimente **Errol**, le chatbot cadré sur
  chaque article (API compatible OpenAI, gratuit, quotas généreux).
- Cache mémoire côté serveur (`lib/cache.ts`)

## Comment les références sont générées (important)

Le modèle Groq ne "sait" pas quelles pages web existent réellement — lui
demander de générer des liens directement produirait des URLs plausibles
mais fausses. À la place :
1. Groq propose 3-5 mots-clés par vue explicative.
2. Le backend relance une **vraie recherche Currents** avec ces mots-clés.
3. Les 1-2 meilleurs résultats réels sont attachés comme références.

Ça ajoute de la latence (plusieurs appels Currents par analyse, en
parallèle) et consomme plus de quota — à surveiller si l'usage grandit.

## Langue de l'interface : ce qui a changé (important)

Avant, changer la langue changeait aussi **quels articles étaient
récupérés** (les fournisseurs d'actu renvoient des sources différentes selon la
langue demandée) — l'information elle-même n'était donc plus la même. C'est
corrigé structurellement :

- **La récupération des articles est toujours en anglais**, fixée en dur
  dans `lib/newsApi.ts` (`FETCH_LANGUAGE = "en"`) — ce n'est jamais un
  paramètre exposé à l'utilisateur. Il n'y a donc plus qu'un seul jeu
  d'articles possible, quel que soit le sélecteur de langue.
- Le sélecteur FR/EN dans le header ne change que **l'affichage** :
  - Les articles (titre + description, écrits en anglais à la source) sont
    traduits à la volée vers le français via Groq quand `lang === "fr"`.
  - Les métadonnées de thème (`lib/themes.ts`, écrites en français) sont
    traduites vers l'anglais quand `lang === "en"`.
  - Les libellés d'interface (boutons, titres de section, bannière
    d'accueil) viennent d'un dictionnaire statique (`lib/i18n.ts`), pas
    d'un appel IA — plus rapide, gratuit, et sans risque d'erreur de
    traduction sur ces textes courts.
- Chaque traduction dynamique est mise en cache côté serveur (par contenu +
  langue), donc un même thème n'est retraduit qu'une fois par langue, pas à
  chaque visite.

**Limite actuelle assumée** : seules deux langues d'interface sont
pleinement supportées (FR, EN) avec un dictionnaire écrit à la main pour
garantir la qualité des textes courts. L'architecture de traduction
dynamique (`lib/translate.ts`) fonctionne déjà pour n'importe quelle langue
cible pour le *contenu* (articles, contexte de thème) — ajouter une
troisième langue d'interface (ES, DE...) ne demande que d'ajouter ses
entrées dans `lib/i18n.ts`.

## Le volet des vues explicatives est repliable

Le bouton change de libellé selon l'état : "Voir les vues explicatives" au
premier clic (déclenche la génération), puis "Masquer" / "Revoir les vues
explicatives" pour replier/déplier sans relancer Groq — l'analyse déjà
générée reste en mémoire côté client.



Une fois l'analyse d'un article générée, un bouton "Discuter avec Errol"
ouvre une petite conversation cadrée : Errol ne répond qu'aux questions sur
cet article précis, l'analyse générée, ou l'actualité liée aux 40 thèmes du
site. Toute question hors périmètre (aide personnelle, code, sujets sans
rapport) reçoit une réponse de refus fixe plutôt qu'une tentative de
répondre quand même — c'est imposé par le prompt système dans
`lib/errolChat.ts`, pas par un filtre a posteriori, donc ça peut
occasionnellement être contourné par une reformulation habile : ce n'est
pas un mécanisme de sécurité infaillible, juste un cadrage de premier
niveau.

## Précision du classement par thème

Deux correctifs pour que les articles récupérés correspondent vraiment au
thème sélectionné :

1. **Expressions entre guillemets** — `lib/themes.ts` mettait les
   expressions à plusieurs mots sans guillemets (`venture capital OR...`),
   ce qui pouvait faire matcher n'importe quel article contenant juste
   "venture" isolément. Toutes les expressions à plusieurs mots sont
   maintenant entre guillemets (`"venture capital" OR...`) pour forcer une
   correspondance de phrase exacte.
2. **Filtre sémantique post-récupération** (`lib/relevanceFilter.ts`) — pour
   les thèmes en recherche booléenne (33 des 41, les 8 restants utilisent
   les vraies catégories Currents), un appel Groq supplémentaire juge la
   pertinence de chaque titre récupéré par rapport au thème et écarte ceux
   qui ne correspondent pas vraiment (ex: un article sur une boisson
   énergisante n'a rien à faire dans "Énergie"). En cas d'échec ou de doute,
   il dégrade proprement vers la liste non filtrée plutôt que de casser la
   page.

Ça ajoute un appel Groq par thème chargé (mis en cache avec le reste), donc
un peu de latence au premier chargement de chaque thème, aucune au suivant.

## Le lecteur intégré : ce qu'il faut savoir

Cliquer sur "Lire l'article" ouvre une fenêtre avec le site d'origine chargé
dans un `<iframe>`, pour rester visuellement sur YouKnow. **Certains sites
bloquent volontairement cet affichage** (en-tête `X-Frame-Options` ou CSP
`frame-ancestors`) — dans ce cas la page reste blanche et un lien "ouvrir
dans un nouvel onglet" prend le relais. C'est une limite côté site source,
pas un bug de l'app : reproduire le texte intégral d'un article sur YouKnow
poserait un problème de droit d'auteur, donc l'iframe (qui affiche
l'original, sans le copier) est la solution retenue.

## Installation

```bash
npm install
cp .env.example .env.local
```

Remplis `.env.local` :

1. **CURRENTS_API_KEY** — [currentsapi.services](https://currentsapi.services)
   (inscription en 1 minute, ~1000 requêtes/jour, aucune carte bancaire)
2. **GROQ_API_KEY** — [console.groq.com](https://console.groq.com)

Puis :

```bash
npm run dev
```

## Limites connues à ce stade (MVP)

- **Cache mémoire, pas persistant** entre instances serverless — voir
  [Upstash Redis](https://upstash.com) pour fiabiliser.
- **Quota Currents à surveiller** : chaque analyse déclenche jusqu'à 4
  recherches de références en plus de l'appel Groq. Avec ~1000 req/jour
  gratuites, ça reste correct pour un usage perso mais pas pour un vrai
  trafic public.
- **Pas de nom de source explicite chez Currents** : l'API ne renvoie pas
  de champ "source" — `lib/newsApi.ts` utilise l'auteur s'il existe, sinon
  le nom de domaine extrait de l'URL, en repli.
- **8 des 41 thèmes ont une vraie catégorie Currents** (général, économie,
  santé, RH, immobilier, politique, éducation, sport) ; les 33 autres
  reposent sur la recherche booléenne (voir `lib/themes.ts`).
- **39 des 40 thèmes reposent sur une recherche par mots-clés** plutôt
  qu'une catégorie Currents dédiée —
  résultats sont donc un peu moins précis que sur les thèmes qui ont une
  vraie catégorie (Économie mondiale, Santé, Éducation, RH, Immobilier,
  Politique publique, Sport).
- **Certains sites refuseront le lecteur intégré** (voir plus haut) — rien
  à faire côté YouKnow, c'est une restriction du site source.
- **Une seule langue** : flux en français (`language=fr`).
- **Noms de modèles** : vérifie la liste à jour sur
  [console.groq.com/docs/models](https://console.groq.com/docs/models) si
  `llama-3.3-70b-versatile` cesse de fonctionner.

## Structure

```
app/
  page.tsx                → sidebar + un seul thème actif à la fois
  layout.tsx              → polices + styles globaux
  api/news/route.ts        → GET ?theme=<id>, appelle Currents, cache 10 min
  api/translate/route.ts   → POST, traduction de contenu via Groq, cache 6 h
  api/analyze/route.ts     → POST, Groq + recherche de références, cache 6 h
  api/chat/route.ts        → POST, conversation Errol cadrée sur un article
lib/
  themes.ts                 → configuration des 40 thèmes groupés par domaine
  newsApi.ts                → client Currents (catégorie / recherche booléenne / références)
  relevanceFilter.ts          → filtre sémantique Groq post-récupération (précision par thème)
  translate.ts               → traduction de contenu (articles, contexte de thème) via Groq
  i18n.ts                    → dictionnaire d'interface FR/EN
  errolAnalysis.ts           → prompt + appel Groq, renvoie vues + mots-clés
  cache.ts                   → cache mémoire TTL
  types.ts                   → types partagés
components/
  Header.tsx                 → logo + wordmark "YouKnow"
  Sidebar.tsx                 → navigation groupée par domaine
  NewsCard.tsx                 → carte article, ouvre le lecteur intégré
  ArticleReader.tsx             → modal avec iframe de l'article original
  ViewsPanel.tsx                → onglets des vues + références par vue
  ErrolChat.tsx                  → chat cadré sur l'article, une fois l'analyse générée
public/
  logo.svg                    → logo (pages + loupe : information et analyse)
```
# YouKnow
