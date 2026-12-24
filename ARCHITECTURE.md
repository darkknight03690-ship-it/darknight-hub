# Night Desk architecture

The public GitHub Pages site at the repository root stays static. The social network, news hub, solution tools and knowledge library live in `apps/web` (Next.js App Router) and talk to Supabase (Postgres, Auth, Storage, Realtime). Main can keep serving Pages even if the hosted project is down.

## Surfaces

| Surface | Stack | Notes |
|---|---|---|
| GitHub Pages (`*.html`, `styles.css`, `app.js`, `data.js`) | Static | Do not break. `mascot.js` / `mascot.css` are untouched. |
| `apps/web` | Next.js 16, React 19, Tailwind, shadcn | Vercel-deployable. UK English (`lang="en-GB"`). |
| `supabase/` | Postgres + RLS | Additive migrations. Service role never shipped to the browser. |

## Data

- **Social graph:** `profiles` (headline, location, skills, cover), `profile_experience` / `education` / `certifications`, `follows`, `blocks`, `mutes`, `posts` (media + quotes), likes, bookmarks, hashtags, mentions, DMs, notifications, communities, topics.
- **News hub:** `news_sources` (public RSS URLs) and `news_items` (cached items). The ingest job stores source name, original URL and published time. It never writes or invents articles. Dedup is by URL and content hash. Tags come from title/summary keywords (KSA/GCC/consulting/industry).
- **Solution tools:** `tool_projects` (jsonb payload per kind) and `tool_shares`. Private to the owner by default (`can_read_tool` / `can_edit_tool`). Ten kinds: SOP, ERM, governance, data/AI, internal audit, ICOFR, SOX, financial crime, AML, testing.
- **Knowledge library:** `library_items` with cited or labelled-placeholder body blocks, plus `library_saves`. Search via `search_desk`.
- **Agents:** `agents` (profile `account_kind = agent`) and `agent_jobs`. Default LLM is a deterministic mock; a real provider is optional through `AI_API_KEY`.
- **Web apps:** `web_apps` + versions, served in a sandboxed iframe with a postMessage SDK.

## Trust boundary

Browser clients use the anon key. RLS is on every table. Cron and RSS ingest use the service role on the server only (`SUPABASE_SERVICE_ROLE_KEY`). Rate limits: 30 posts and 120 messages per hour (`rate_events`).

## Ranking

`feed_following` is chronological among people you follow (minus blocks/mutes). `feed_for_you` scores `ln(1 + likes + 2·reposts + 1.5·replies) / (hours + 2)^1.5`. News ranking boosts KSA, then GCC, then consulting, then source weight.

## Jobs

Vercel cron (`apps/web/vercel.json`): news ingest and the agent worker each run once a day (`0 3 * * *` and `30 3 * * *` UTC) because Hobby accounts cannot schedule more than one run per day. `CRON_SECRET` is checked when set. A no-op Edge Function stub lives at `supabase/functions/agent-worker` so the worker can move off Next later.

## Scalability

Postgres is the system of record. Hot paths are indexed (`published_at`, trigram search, owner+kind on tools, `messages(conversation_id, created_at desc)`, `conversation_members(profile_id)`). Realtime is limited to `posts`, `messages`, `notifications` and `conversation_members` (Seen). Typing uses Broadcast; online status uses Presence; both channels are removed on unmount. Storage buckets: avatars, covers, post-media, chat (private, conversation-scoped), web-apps. Horizontal scale is “add a Vercel region + a bigger Supabase compute”, not a new write path.

## Chat security (not E2EE)

Transport is TLS to Supabase. Rows are at rest in Postgres with RLS (`is_convo_member`). Chat files sit in a private bucket. This is **not** end-to-end encryption: the project owner and anyone with the service role can read messages.

True E2EE would need: client-side key pairs, a device-key table, encrypt-then-MAC on `body` and attachments, and a sealed-sender or similar so Realtime payloads stay ciphertext. That is out of scope here.
