# Night Desk — hosted backend setup

The GitHub Pages site stays static. It talks to a hosted [Supabase](https://supabase.com) project (Postgres, Auth, Storage, Row Level Security) from the browser. Until `config.js` has a real URL and anon key, the site keeps serving `data.js` and main cannot break.

Do **not** put the service-role key, database password, or any other secret in the repository. Only the project URL and the **anon / publishable** key belong in `config.js`.

## 1. Create the hosted project

1. Open [https://supabase.com/dashboard](https://supabase.com/dashboard) and sign in (GitHub is fine).
2. **New project**. Name it `night-desk` (or similar). Choose a region close to readers. Set a strong database password and store it in a password manager — it is never committed here.
3. Wait until the project is healthy.

Self-hosting the same open-source stack is also valid. Point `config.js` at that API URL instead.

## 2. Paste the public API values

In the dashboard: **Project Settings → API**.

Copy:

- **Project URL** (looks like `https://xxxxxxxx.supabase.co`)
- **anon public** key (JWT). On newer dashboards this is the **publishable** key; either works with the pinned `supabase-js` on the site.

Edit `config.js` in this repository:

```js
window.ND_CONFIG = {
  supabaseUrl: "https://YOUR-PROJECT.supabase.co",
  supabaseAnonKey: "YOUR_ANON_OR_PUBLISHABLE_KEY",
  linkedInOAuth: false
};
```

Commit that change on a branch and merge only when you are ready for the live desk. Until then, leave the strings empty so Pages keeps using example `data.js`.

## 3. Auth URLs (magic link)

In **Authentication → URL configuration**:

**Site URL**

- `https://darkknight03690-ship-it.github.io/darknight-hub/`

**Redirect URLs** (add each exactly):

- `https://darkknight03690-ship-it.github.io/darknight-hub/`
- `https://darkknight03690-ship-it.github.io/darknight-hub/index.html`
- `https://darknight.online/`
- `https://darknight.online`
- `http://darknight.online/`
- `http://127.0.0.1:8000/`
- `http://localhost:8000/`

**Authentication → Providers → Email**

- Enable the email provider.
- Confirmations: on for production (magic link).
- Magic link / OTP is the supported sign-in. Password is unused by the site.

Local development uses Mailpit at `http://127.0.0.1:54324` instead of real email.

## 4. LinkedIn OAuth (optional)

Leave `linkedInOAuth: false` until this is done. The site will not show a LinkedIn button until the flag is true.

1. Create a LinkedIn Developer app with the **Sign In with LinkedIn using OpenID Connect** product.
2. Set the authorised redirect URL to  
   `https://YOUR-PROJECT.supabase.co/auth/v1/callback`
3. In Supabase: **Authentication → Providers → LinkedIn (OIDC)**. Paste Client ID and Secret.
4. Set `linkedInOAuth: true` in `config.js`.

## 5. Run the migrations

From a machine with the [Supabase CLI](https://supabase.com/docs/guides/local-development/cli/getting-started):

```bash
supabase login
supabase link --project-ref YOUR_PROJECT_REF
supabase db push
```

`YOUR_PROJECT_REF` is the subdomain of the project URL.

Alternatively, in the dashboard **SQL Editor**, paste and run `supabase/migrations/20261209001651_night_desk.sql` once. Do not paste `seed.sql` into production unless you want the fictional example library.

## 6. Optional example seed

`supabase/seed.sql` is **example content only** (fictional people, toolkits, dates and counts). Use it on a throwaway project or local stack (`supabase db reset`), not on a live community with real members.

Local startup and resets load `seed.sql` followed by `seed_social.sql`.

## 7. Promote the first admin

After you sign in on the site once (so `auth.users` and `profiles` exist), run in **SQL Editor**:

```sql
update public.profiles
set app_role = 'admin'
where id = (select id from auth.users where email = 'YOUR_EMAIL');
```

Replace `YOUR_EMAIL` with the address you used for the magic link.

Roles:

- `member` — default. Submit toolkits, adapt, lantern, reply, report, edit own profile.
- `author` — also draft insights and publications.
- `editor` — also publish insights and publications.
- `admin` — approve / reject toolkits, view reports, plus editor rights.

Promote further authors and editors the same way. Members cannot change `app_role` from the browser.

## 8. Storage

The migration creates a private bucket `toolkit-files` (50 MiB, office-document MIME types). Re-run the migration’s storage section only if the bucket is missing.

## 9. Confirm it is live

1. Open `https://darkknight03690-ship-it.github.io/darknight-hub/` — the hero kicker should read “For the consultants, by the consultants”.
2. Request an invite with your email; open the magic link.
3. Submit a toolkit, tick the governance acknowledgement, and approve it from **Admin**.
4. Adapt it, light a lantern, post a reply.

If `config.js` is empty or the hosted project is unreachable, the site falls back to `data.js` automatically.

## Local stack (developers)

Needs Docker with working container networking (`net.bridge.bridge-nf-call-iptables=0` if same-bridge traffic is dropped).

```bash
supabase start
node --test tests/*.test.mjs
supabase test db
python3 -m http.server 8000
```

Point a **local-only** copy of `config.js` at `http://127.0.0.1:54321` and the anon key from `supabase status`. Do not commit those values. Magic-link emails appear in Mailpit: `http://127.0.0.1:54324`.

## Social app (`apps/web`)

The Next.js desk is separate from Pages. After `supabase start`:

```bash
cd apps/web
cp .env.example .env.local   # then paste URL, anon and service-role from supabase status
npm install
npm run dev
```

News ingest and the agent worker are Vercel cron routes (`/api/cron/news`, `/api/cron/agents`). They run once a day (`0 3 * * *` and `30 3 * * *` UTC) because of the Vercel Hobby limit. Set `CRON_SECRET` on Vercel. Leave `AI_API_KEY` empty to keep the mock provider.

Seed (`supabase/seed_social.sql`) is EXAMPLE content: fictional people, North Lantern Holdings tool files, and cited library entries. News items are **not** seeded; they are fetched from public RSS.
