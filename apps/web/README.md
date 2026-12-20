# Night Desk (apps/web)

Next.js App Router app for the Night Desk social network. The GitHub Pages site at the repository root stays static.

## Run locally

1. From the repository root: `supabase start` (Docker required).
2. Copy `.env.example` to `.env.local` and fill `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY` and `SUPABASE_SERVICE_ROLE_KEY` from `supabase status`. Never commit `.env.local`.
3. `npm install` then `npm run dev` in this directory.
4. Sign in with the EXAMPLE account `night.e2e@example.invalid` / `NightDesk-E2E-Pass-9`.

## Scripts

- `npm run lint` / `npm run typecheck` / `npm test` / `npm run test:e2e`

## Rules

- UK English.
- News is cached from public RSS only. Source name, original link and published time are stored. No invented articles.
- Tool projects are private (RLS) unless shared. Seed data is labelled EXAMPLE. No Protiviti or real-client content.
- Library statements are cited or labelled placeholders.
