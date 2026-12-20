# Join the desk — go-live runbook

Draft only. Do not merge or deploy until Ankit says yes. This repository does not create provider accounts.

The public site stays on GitHub Pages (`main` / `/`). The join API is a separate Vercel serverless app that writes to Supabase Postgres and sends mail through a provider adapter.

## What was reused

From draft PR #8 (`cursor/night-desk-supabase-fd83`):

- `supabase/config.jsonc` with `project_id` `darknight-hub`, API `54321`, db `54322`, Studio `54323`, Mailpit UI `54324`
- RLS on by default, no anon policies (deny)
- pgTAP `BEGIN` / `plan` / `finish` / `ROLLBACK`
- Mailpit as the local mail catcher
- Never commit the service-role key

From draft PR #14 (`cursor/night-desk-social-6239`):

- `.env.example` as names only
- `SUPABASE_URL` / `SUPABASE_SERVICE_ROLE_KEY` naming
- Vercel as the hosted Node runtime

This PR does **not** copy the Night Desk profiles/toolkits schema or `apps/web`. Join tables are additive (`desk_signups`, `desk_join_rate_events`) with a later migration timestamp so they can sit beside PR #8 and #14 later.

## Stack (all free tiers)

| Piece | Choice | Free tier | Paid flag |
|---|---|---|---|
| Site | GitHub Pages from `main` | Included with the public repo | Do not buy GitHub Team for this |
| API | Vercel Hobby serverless (`/api/join`, `/api/confirm`, `/api/unsubscribe`, `/api/admin/export`) | Hobby: 100 GB-hours and 1 million invocations per month, [vercel.com/docs/plans/hobby](https://vercel.com/docs/plans/hobby) | Do not attach paid add-ons |
| Database | Supabase Postgres (hosted Free, or CLI locally) | Free project limits, [supabase.com/pricing](https://supabase.com/pricing) | Do not enable paid compute |
| Mail | Resend adapter, or SMTP | Resend 3,000 emails / month and 100 / day, [resend.com/pricing](https://resend.com/pricing) | Stop before a paid Resend plan |
| Local mail | Supabase CLI Mailpit | Free | `MAIL_HOST=127.0.0.1`, `MAIL_PORT=54325` |

A third-party form post (Buttondown, Formspree, Tally) is **not** the join backend. `classic/index.html` still embeds `https://buttondown.com/api/emails/embed-subscribe/user14`. That username is a possibly existing Buttondown account from git history (PR #1). Do not assume it is Ankit's. Do not send production Night Desk joins there.

## Env vars (names only)

Set these on the Vercel project and in `.env.local` for development. Values never belong in git.

| Name | Where |
|---|---|
| `SITE_URL` | Public Pages origin, `https://darknight.online` in production |
| `JOIN_TOKEN_SECRET` | Long random string; used to hash confirm and unsubscribe tokens |
| `JOIN_ADMIN_TOKEN` | Bearer token for `GET /api/admin/export` |
| `JOIN_STORE` | `supabase` in production |
| `SUPABASE_URL` | Project URL |
| `SUPABASE_ANON_KEY` | Anon / publishable key (not used by the join API; listed for later PRs) |
| `SUPABASE_SERVICE_ROLE_KEY` | Server only |
| `MAIL_DRIVER` | `resend` or `smtp` |
| `MAIL_FROM` | From address the provider accepts |
| `RESEND_API_KEY` | Only if `MAIL_DRIVER=resend` |
| `MAIL_HOST` / `MAIL_PORT` | Only if `MAIL_DRIVER=smtp` |
| `JOIN_CORS_ORIGINS` | Extra origins; `https://darknight.online`, `https://darkknight03690-ship-it.github.io` and localhost are already allowed |
| `JOIN_RATE_IP_MAX` | Optional, default 8 / window |
| `JOIN_RATE_EMAIL_MAX` | Optional, default 3 / window |
| `JOIN_RATE_WINDOW_SECONDS` | Optional, default 3600 |
| `JOIN_CONFIRM_TTL_SECONDS` | Optional, default 172800 (48 hours) |
| `JOIN_TEST_MODE` | Local join-dev-server only. Never set on Vercel |

`join-config.js` on Pages takes **one public value**: `apiBase` (the Vercel origin, no trailing slash). No secrets.

## Local preview (this VM / a laptop)

Equivalent to `supabase start` plus `vercel dev`, without creating a Vercel project:

Use two terminals. The API process stays in the foreground. Do not use `python3 -m http.server` — it binds every interface and would serve `.env.local`.

```bash
npm install
# If Docker works:
#   npx supabase start
#   JOIN_STORE=supabase MAIL_DRIVER=smtp MAIL_HOST=127.0.0.1 MAIL_PORT=54325 \
#     SUPABASE_URL=http://127.0.0.1:54321 \
#     SUPABASE_SERVICE_ROLE_KEY=<local-service-role> \
#     npm run dev:api
# This environment has no Docker daemon, so the committed default is PGlite + in-memory mail.

# Terminal 1 — API (127.0.0.1:3001)
JOIN_TEST_MODE=1 JOIN_STORE=pglite MAIL_DRIVER=memory JOIN_API_PORT=3001 npm run dev:api

# Terminal 2 — site (127.0.0.1:8000, denies dotfiles and node_modules)
npm run dev:site
```

Open `http://127.0.0.1:8000/#join`. `join.js` uses `http://127.0.0.1:3001` when the hostname is localhost and `apiBase` is empty.

Tests:

```bash
npm test
npx playwright test
```

Mailpit UI, when Supabase CLI is running: `http://127.0.0.1:54324`.

## Vercel preview (Ankit only — do not run from this agent)

This agent must not create a Vercel project or a preview deployment.

When Ankit says yes:

1. Install the Vercel CLI and log in as the Dark Night owner.
2. From the repository root (GitHub Pages HTML stays at `/`; functions live in `/api`):

```bash
npx vercel login
npx vercel link
npx vercel env add JOIN_TOKEN_SECRET
npx vercel env add JOIN_ADMIN_TOKEN
npx vercel env add JOIN_STORE
npx vercel env add SUPABASE_URL
npx vercel env add SUPABASE_SERVICE_ROLE_KEY
npx vercel env add MAIL_DRIVER
npx vercel env add MAIL_FROM
npx vercel env add RESEND_API_KEY
npx vercel env add SITE_URL
npx vercel
```

3. Confirm `JOIN_STORE=supabase` and that `JOIN_TEST_MODE` is unset.
4. Paste the resulting `https://….vercel.app` origin into `join-config.js` as `apiBase`.
5. Optional production domain: add `api.darknight.online` as a Vercel CNAME (see DNS below), then use that as `apiBase` instead of `vercel.app`.

Hobby is enough. Do not upgrade the team.

## Ankit's hosted setup

### 1. Supabase

1. Open [https://supabase.com/dashboard](https://supabase.com/dashboard) and create a project (GitHub sign-in is fine). Store the database password in a password manager.
2. Project Settings → API: copy Project URL and **service role** key into Vercel env vars. Never commit the service role key.
3. `npx supabase link --project-ref YOUR_REF`
4. `npx supabase db push` (applies `supabase/migrations/20261209140000_desk_signups.sql`)
5. Optional check: `npx supabase test db`

If PR #8 has already been pushed to the same project, this migration is additive and should apply after `20261209001651_night_desk.sql`.

### 2. Mail

Pick one:

- **Resend (preferred for production).** Create a free account at [resend.com](https://resend.com). Verify a from-address. Put `RESEND_API_KEY` and `MAIL_FROM` on Vercel. Set `MAIL_DRIVER=resend`. Stay on the free 3,000 / month plan.
- **SMTP.** Local Mailpit only (`MAIL_HOST=127.0.0.1`). The adapter is unauthenticated and has no TLS. Remote SMTP is refused unless `MAIL_SMTP_ALLOW_REMOTE=1`. Production mail should use Resend.

Do not create the Resend account from this agent.

### 3. `join-config.js`

```js
window.ND_JOIN = {
  apiBase: "https://YOUR-PROJECT.vercel.app",
  joinForm: true,
  githubNewIssue: "https://github.com/darkknight03690-ship-it/darknight-hub/issues/new?title=Join%20the%20desk&body=..."
};
```

Commit that origin (not a secret) when the API is live. Until then, production Pages with an empty `apiBase` falls back to a prefilled GitHub issue, which is the interim path that works with no provider accounts. Confirm and unsubscribe pages still need `apiBase` once mail has gone out.

### 4. DNS / routing

| Option | Change | When |
|---|---|---|
| Use the `vercel.app` URL | None | Fastest go-live |
| `api.darknight.online` | CNAME `api` → `cname.vercel-dns.com` (or the target Vercel shows) | If Ankit wants a first-party API host |

GitHub Pages continues to serve `darknight.online`. Do not point the apex at Vercel.

CORS already allows `https://darknight.online`, `https://darkknight03690-ship-it.github.io`, and localhost. If a `www` host is added later, it is already on the allow-list.

## Rollback

1. Keep `apiBase` pointing at the live API. Clearing it breaks confirmation and unsubscribe links already in inboxes.
2. Set `joinForm: false` in `join-config.js` and merge that to `main`. The public join form then falls back to the GitHub issue and stops posting new signups. Confirm and unsubscribe still call the API.
3. On Vercel: pause the project or remove env vars so new API writes return 503 only after existing confirm/unsubscribe traffic can stop.
4. On Supabase: the rows stay until Ankit deletes them. Do not drop the tables from a Pages-only rollback.
5. Mail: revoke the Resend API key if mail must stop.

## Admin export

`join-admin.html` is not in the public nav. `GET /api/admin/export` with `Authorization: Bearer $JOIN_ADMIN_TOKEN` returns CSV. Missing or wrong tokens return 401.

## Local secrets for this agent

The join-dev-server fills development placeholders for `JOIN_TOKEN_SECRET` and `JOIN_ADMIN_TOKEN` only when those names are unset. They are not production secrets and are not committed.

## data-demo sweep (D1–D7)

The SEO audit listed 12 rendered `[data-demo]` elements on four pages, driven by a document-level click handler in `app.js` that called `preventDefault`, un-hid `#demo-note`, and focused it (page jump). That handler and every `#demo-note` are gone. Remaining inert controls use `.is-inert` / disabled styles. GitHub Discussions are off on this repository (`has_discussions: false`), so discussion actions open Issues.

| ID | Control | Status |
|---|---|---|
| D1 | Join form (`index.html`) | **Fixed.** `type=submit`, Enter submits, consent line to `privacy.html`, no not-connected notes. Backend is this runbook. |
| D2 | Toolkit “Adapt this toolkit” | **Fixed.** Real link to `about.html#contribute`. |
| D3 | Toolkit “Download” | **Disabled / removed.** No files in the repo to serve. Sample contents stay listed. |
| D4 | Toolkit “Light a lantern” | **Disabled / hidden.** Likes belong with PR #8 `light_lantern`, not this join PR. Counts stay labelled sample. |
| D5 | Toolkit “Post reply” + `#reply` | **Fixed.** Textarea removed. Link opens a GitHub issue for that toolkit. |
| D6 | Community “Start a discussion” | **Fixed.** Link opens a GitHub issue. |
| D7 | Library `pubCard()` “Read (example)” | **Disabled.** Six inert `<span class="link is-inert">` — no document files to link. |
