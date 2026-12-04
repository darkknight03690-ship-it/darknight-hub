# DarkNight Hub

Public landing for darknight.online (Pulse waitlist stub).

GitHub Pages: enable Settings → Pages → Deploy from branch `main` / root.

Open locally: `python3 -m http.server 8000` then http://localhost:8000/ (homepage) or http://localhost:8000/finland.html (Finland-connected Pulse intake).

## Finland lead page

[`finland.html`](finland.html) is a static, same-visual-system intake for Finland-connected Pulse leads (name, work email, organisation, role, Finland connection). It posts to the live Buttondown `user14` embed used on `index.html`, with a `finland` tag and source metadata. It does not replace the homepage waitlist.

## Mobile ops pack (Z Fold / Termux)

Authorized-testing playbook and bootstrap scripts for a portable Android ops station:

- [Master guide](docs/mobile/Z-FOLD-OPS-STATION.md)
- [Device profile template](docs/mobile/DEVICE-PROFILE.md)
- Termux: `mobile/termux/bootstrap-darknight.sh`
