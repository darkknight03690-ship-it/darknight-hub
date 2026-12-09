# DarkNight Hub

Public GitHub Pages site for darknight.online.

GitHub Pages is the built-in **Deploy from a branch** builder (`main` / `/`). There is no custom Actions workflow and no Jekyll config. `.nojekyll` is present so files are served as-is.

- **Night Desk** (consultant community prototype) is the site at the Pages root.
- The previous Pulse waitlist homepage is preserved at [`classic/`](classic/index.html).
- Prototype notes (unchanged from the source pack): [`docs/night-desk/README.md`](docs/night-desk/README.md)

Namecheap still 302-forwards `http://darknight.online` to this Pages URL. DNS is not set in this repository.

## Mobile ops pack (Z Fold / Termux)

Authorized-testing playbook and bootstrap scripts for a portable Android ops station:

- [Master guide](docs/mobile/Z-FOLD-OPS-STATION.md)
- [Device profile template](docs/mobile/DEVICE-PROFILE.md)
- Termux: `mobile/termux/bootstrap-darknight.sh`
