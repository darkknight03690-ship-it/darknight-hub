# Night Desk — community prototype (darknight.online)

**Status: Not deployed.** Static local prototype. No git push, deploy, DNS change or PR.

**EXAMPLE CONTENT.** Every person, toolkit, article, publication, discussion, count (lanterns, adaptations,
replies, contributions), version and date is fictional example data held in `data.js`. No real firms, clients or
statistics. Every page shows an "Example content" banner.

## Concept
A community library for management consultants (toolkits, insights, publications, discussions), themed around the
consultant's night: the late-night deck, the 2 am model check, the night before the steerco, the red-eye.
Dark Night brand: #0E0E0E base, #14C370 accent, greys #B9B9B9–#DCDCDC, green blob icon. UK English, lang="en-GB".

Vocabulary: Toolkit (versioned reusable asset) · Adapt (make your own copy) · Contribution (improvement offered back)
· Version (dated note per change) · Lantern (peer thank-you).

## Pages
| File | Page |
|---|---|
| index.html | Home |
| toolkits.html | Toolkits library (working filters: search, practice, format, sector, sort; `?practice=` URL param) |
| toolkit.html?id=steerco-pack | Toolkit detail (any toolkit id works) |
| insights.html / article.html?id=night-before-steerco | Insights and featured article |
| library.html | Midnight Library (publications) |
| contributor.html?id=lena-marsh | Contributor profile with night-hours activity strip |
| community.html | Discussions |
| about.html | How it works, contribution guidelines, governance |

## Run locally
Open `index.html` directly, or serve: `python3 -m http.server` from the parent folder and visit `/community-night/`.
All links are relative, so it works under a subpath (e.g. GitHub Pages project site). Plain HTML/CSS/vanilla JS, no build step.

## Swap data
Replace `data.js` (same shape). Buttons such as Adapt, Download, Post reply and Request an invite are non-functional by design.
