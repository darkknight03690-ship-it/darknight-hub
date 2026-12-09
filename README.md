# DarkNight Hub

Public GitHub Pages site for darknight.online.

GitHub Pages is the built-in **Deploy from a branch** builder (`main` / `/`). `.nojekyll` is present so files are served as-is.

- **Night Desk** (consultant community) is the site at the Pages root.
- The previous Pulse waitlist homepage is preserved at [`classic/`](classic/index.html).
- Backend setup (Supabase, magic link, migrations): [`SETUP.md`](SETUP.md)
- Social network, news hub, solution tools and knowledge library: [`apps/web`](apps/web) (Next.js). Architecture: [`ARCHITECTURE.md`](ARCHITECTURE.md).
- Open-source licences: [`LICENCES.md`](LICENCES.md)
- Prototype notes: [`docs/night-desk/README.md`](docs/night-desk/README.md)

The static site reads `data.js` until `config.js` has a hosted project URL and anon key. Main never depends on a live backend.

Namecheap still 302-forwards `http://darknight.online` to this Pages URL. DNS is not set in this repository.

## Mobile ops pack (Z Fold / Termux)

Authorized-testing playbook and bootstrap scripts for a portable Android ops station:

- [Master guide](docs/mobile/Z-FOLD-OPS-STATION.md)
- [Device profile template](docs/mobile/DEVICE-PROFILE.md)
- Termux: `mobile/termux/bootstrap-darknight.sh`
