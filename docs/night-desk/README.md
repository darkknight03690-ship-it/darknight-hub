# Night Desk — community library (darknight.online)

**Status:** Static GitHub Pages site plus a Next.js social desk in [`apps/web`](../../apps/web) (draft). Optional hosted backend is Supabase (see [`SETUP.md`](../../SETUP.md)). With empty `config.js` the Pages site uses `data.js` exactly as the prototype. Architecture: [`ARCHITECTURE.md`](../../ARCHITECTURE.md).

**EXAMPLE CONTENT.** `data.js` and `supabase/seed.sql` are fictional. No real firms, clients or statistics.

## Concept
A community library for management consultants (toolkits, insights, publications, discussions), themed around the
consultant's night. Dark Night brand: #0E0E0E base, #14C370 accent, greys #B9B9B9–#DCDCDC. UK English, lang="en-GB".

Vocabulary: Toolkit · Adapt · Contribution · Version · Lantern.

## Pages
| File | Page |
|---|---|
| index.html | Home |
| toolkits.html | Toolkits library |
| toolkit.html?id=steerco-pack | Toolkit detail |
| insights.html / article.html | Insights |
| library.html | Midnight Library |
| contributor.html | Contributor profile (night-hours from activity timestamps when live) |
| community.html / discussion.html | Discussions and replies |
| about.html | How it works, contribution guidelines, governance |
| submit.html | Submit a toolkit (governance acknowledgement) |
| account.html | Member profile |
| admin.html | Approve queue and reports |

## Run locally
`python3 -m http.server 8000` from the repository root. Optional: `supabase start` and fill a local-only `config.js` (do not commit keys).

## Data
Without backend config, `data.js` is the catalogue. Buttons stay demo-only. With a connected project, the same pages load live rows and the existing actions (join, adapt, lantern, reply, report, submit) talk to Postgres through RLS.
