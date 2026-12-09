# Licences

Night Desk on GitHub Pages is static HTML, CSS and JavaScript in this repository. The hosted backend is the open-source Supabase stack. No proprietary SaaS client libraries are required.

This file lists **runtime and test dependencies** shipped or invoked by this work. It is not legal advice.

| Component | Used for | Licence | Notes |
|---|---|---|---|
| PostgreSQL | Database | [PostgreSQL Licence](https://www.postgresql.org/about/licence/) | Open source. Hosted by Supabase or self-hosted. |
| Supabase (platform: Studio, CLI, local stack) | Hosted/local API, Auth, Storage, dashboard | [Apache-2.0](https://github.com/supabase/supabase/blob/master/LICENSE) | Open source. Hosted project is optional; self-host is supported. |
| GoTrue (`supabase/auth`) | Magic link and OAuth | [MIT](https://github.com/supabase/auth/blob/master/LICENSE) | |
| PostgREST | REST API over Postgres + RLS | [MIT](https://github.com/PostgREST/postgREST/blob/main/LICENSE) | |
| Storage API (`storage-api`) | Toolkit file uploads | [Apache-2.0](https://github.com/supabase/storage/blob/master/LICENSE) | |
| Kong | Local API gateway in the CLI stack | [Apache-2.0](https://github.com/Kong/kong/blob/master/LICENSE) | Local CLI only. |
| `@supabase/supabase-js` 2.84.0 | Browser client, loaded from jsDelivr as an ES module | [MIT](https://github.com/supabase/supabase-js/blob/master/LICENSE) | No build step. Pinned URL in `js/backend.js`. |
| jsDelivr | CDN for supabase-js | [jsDelivr terms](https://www.jsdelivr.com/); package itself remains MIT | Network dependency for the live site only. Fallback `data.js` does not need it. |
| pgTAP | SQL policy tests (`supabase test db`) | [PostgreSQL Licence](https://github.com/theory/pgtap) | Test-only. |
| Node.js built-in test runner | RLS and happy-path HTTP tests | [MIT](https://github.com/nodejs/node) | Test-only. No npm runtime dependencies. |

The example seed data is fictional and is not a licensed third-party dataset.

Creative Commons licences that appear **on toolkits** (`CC BY 4.0`, `CC BY-SA 4.0`, `CC BY-NC 4.0`) are the licences contributors choose for their own work. They are not licences of this repository’s code.
