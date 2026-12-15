# DUSTBOUND RUN

An original, responsive endless-runner prototype built with React, TypeScript, Vite and Canvas. The game works offline; Supabase is optional for a shared leaderboard.

## Requirements

- Node.js 20.19+ or 22.12+
- npm

## Run locally

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (usually http://localhost:5173).

## Build

```bash
npm run typecheck
npm run build
npm run preview
```

## Supabase setup (optional)

1. Create a Supabase project.
2. Open the SQL Editor and run `supabase/schema.sql`.
3. Copy `.env.example` to `.env.local`.
4. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` using the project's public URL and publishable/anon key.
5. Restart the Vite development server.

Never put a `service_role` or secret key in a Vite environment variable. Variables beginning with `VITE_` are bundled into browser code.

Without Supabase credentials, scores are saved in this browser's local storage and the game remains playable.

### Leaderboard security note

This first version permits public score submissions through Supabase RLS. A browser client can be modified, so submitted scores are not cheat-proof. For a competitive leaderboard, move score validation to a Supabase Edge Function or another trusted server-side endpoint and add rate limiting / anti-cheat checks.

## GitHub and Vercel

- Push this repository to GitHub.
- Import the GitHub repository into Vercel.
- Vercel build settings: Framework `Vite`, build command `npm run build`, output directory `dist`.
- Add the same `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` variables in Vercel if Supabase is enabled.
- Redeploy after changing environment variables.

No Vercel or Supabase credentials are included in this repository.
