# Stellar Run · Chroniques du Cosmos

Un endless runner cosmique original : choisissez votre créature-avatar, fendez la galaxie, collectez des reliques et des power-ups, et grimpez dans le classement mondial.

## Fonctionnalités

- **6 créatures jouables** dessinées à la main (renard, fantôme, phénix, dino, valkyrie, lynx cyber) avec leur propre silhouette en jeu.
- **Endless runner Canvas** : saut (Espace / ↑ / tap), esquive (↓), pause (P), accélération progressive, collisions AABB justes, score en temps réel, record local, Game Over et redémarrage.
- **Reliques ✦** à collecter et **4 power-ups** : Bouclier Nova (absorbe un impact), Aimant Quantique (attire les reliques), Distorsion (ralentit le temps), Double Flux (score ×2).
- **Environnements évolutifs** : la palette et la planète changent toutes les 250 points (Nébuleuse d'Azur, Forge Solaire, Forêt Quantique, Vide Pourpre).
- **Classement** en ligne via Supabase, avec repli automatique sur le classement local.


## Stack

- **React 19 + TypeScript** (UI)
- **Vite** (dev server & build)
- **Tailwind CSS 4** (design system)
- **HTML Canvas** (moteur de jeu 2D, boucle `requestAnimationFrame`)
- **Supabase** (classement en ligne, optionnel)
- **Vitest** (tests unitaires)

## Démarrage

```bash
npm install
npm run dev      # serveur local http://localhost:5173
npm test         # tests unitaires (moteur + stockage local)
npm run build    # build de production (dossier dist/)
npm run preview  # prévisualiser le build
```

Le jeu fonctionne **entièrement sans Supabase** : le classement bascule alors en mode local (les 10 meilleurs scores de l'appareil restent affichés).

## Contrôles

- **Saut** : `Espace`, `↑` ou tap sur l'écran
- **Esquive** : `↓` (rester accroupi)
- **Pause** : `P`

## Activer le classement en ligne (Supabase)

1. Créez un projet sur [supabase.com](https://supabase.com).
2. Dans **SQL Editor**, collez et exécutez le contenu de [`supabase_schema.sql`](./supabase_schema.sql) (table `stellar_scores` + politiques RLS).
3. Copiez `.env.example` en `.env` et renseignez :
   - `VITE_SUPABASE_URL` : *Project Settings → API → Project URL*
   - `VITE_SUPABASE_ANON_KEY` : *Project Settings → API → anon public key*
4. Relancez `npm run dev` (ou redéployez).

> ⚠️ La clé `service_role` ne doit **jamais** être utilisée dans le frontend ni commitée.
> ⚠️ Un score envoyé depuis un navigateur n'est pas inviolable : n'importe qui peut falsifier une requête. Les politiques RLS limitent les abus (format, score positif) mais un classement public de ce type reste indicative. Une vérification serveur (Edge Function signant les scores) serait nécessaire pour un classement compétitif strict.

## Déploiement (Vercel)

1. Poussez le repo sur GitHub.
2. Sur [vercel.com](https://vercel.com) : **Add New → Project**, importez le repo.
3. Framework preset : **Vite** (détecté automatiquement). Build : `npm run build`, Output : `dist`.
4. Ajoutez les variables d'environnement `VITE_SUPABASE_URL` et `VITE_SUPABASE_ANON_KEY` (Project Settings → Environment Variables).
5. **Deploy**. Chaque push sur `main` redéploie automatiquement.

## Architecture

```
src/
├── game/engine.ts      # logique pure du jeu (collisions, difficulté, spawn) + tests
├── lib/storage.ts      # persistance locale (profil, record, classement local) + tests
├── lib/supabase.ts     # client Supabase + envoi/lecture des scores (fallback local)
├── types/game.ts       # définitions des avatars
├── App.tsx             # UI React + boucle de jeu Canvas
├── main.tsx            # point d'entrée
└── index.css           # Tailwind + thème global
```
