# NZERU Education Hub

Online learning platform for Malawi — MSCE, IGSCE, and professional development courses.

**Live site:** _add URL once deployed_

## Overview

NZERU Education Hub is a static marketing and registration site with:

- Public pages for MSCE/IGSCE and professional development programmes
- Online registration flows with fee calculation and invoice generation
- A demo student/staff portal (dashboard) backed by browser `localStorage`
- An on-site assistant widget that answers common questions from a local knowledge base (no external API calls)

## Tech Stack

- Plain HTML, CSS, and vanilla JavaScript — no build step, no framework
- `localStorage` used as a mock database for the demo portal
- Python (`Pillow`) used only for an offline image-compression utility script

## Project Structure

```
Nzeruhub/
├── index.html                  # Homepage
├── pages/                      # Registration, course, and dashboard pages
├── components/assistant/       # Assistant widget markup reference
├── css/                        # Stylesheets
├── js/
│   ├── main.js                 # Shared site behaviour
│   ├── portal.js               # Demo portal logic (localStorage-backed)
│   ├── assistant.js            # Assistant widget UI/behaviour
│   ├── ai/                     # Local knowledge-base "AI" engine (no API key required)
│   └── knowledge/              # Knowledge base content (courses, fees, FAQ, etc.)
├── assets/                     # Images and icons
└── scripts/compress_images.py  # One-off image → WebP compression utility
```

## Running Locally

No build tools required. Any static file server works:

```bash
# Python
python3 -m http.server 8000

# Node
npx serve .
```

Then open `http://localhost:8000` in your browser. Opening `index.html` directly via `file://` also works for most pages, but a local server is recommended since some pages fetch relative resources.

## Demo Portal — Important

`js/portal.js` ships with **hardcoded demo credentials** (e.g. `admin@nzeru.com` / `password`) and stores all data in browser `localStorage`. This is a front-end prototype only:

- There is no real backend, authentication, or data persistence beyond the visitor's browser.
- **Do not treat this as production-ready auth.** Before any real deployment involving actual student/staff data, replace `portal.js` with a real backend (auth provider + database).

## Image Compression Script (optional)

`scripts/compress_images.py` converts a fixed list of large source images to WebP. Requires Python and Pillow:

```bash
pip install Pillow
python3 scripts/compress_images.py
```

This is a one-off maintenance utility, not part of the site runtime.

## Deployment

This is a static site, so it deploys as-is to any static host. For GitHub Pages:

1. Push this repository to GitHub.
2. In the repo settings, enable **Pages** → deploy from the `main` branch, root folder.
3. The site will be available at `https://<username>.github.io/<repo-name>/`.

Note: internal links currently reference paths like `pages/about.html` and `index.html`; verify these resolve correctly under your chosen Pages base path before going live.

## License

See [LICENSE](LICENSE).
