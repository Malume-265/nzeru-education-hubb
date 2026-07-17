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

## Performance

The site was optimized for fast mobile/desktop loads and smooth scrolling:

- **Images**: every raster image now ships as WebP (was JPG/PNG). Homepage image
  payload dropped from ~6.7MB to ~1.35MB (~80% smaller). Images below the fold use
  `loading="lazy"` with explicit `width`/`height` to avoid layout shift; the hero image
  on each page is preloaded via `<link rel="preload" ... fetchpriority="high">`.
- **CSS/JS**: `css/style.min.css`, `css/assistant.min.css`, and every `js/*.min.js` are
  minified builds served in production. The originals (`style.css`, `main.js`, etc.)
  remain as the source of truth — re-minify after editing them (see below).
- **Chat assistant**: the Gemini engine, knowledge base, and chat UI (~40KB across
  8 requests) no longer load on every page visit. The widget shell paints immediately;
  the heavier engine loads during browser idle time (or instantly on click, whichever
  comes first) instead of competing with the page's own content for bandwidth.
- **Scroll smoothness**: removed `background-attachment: fixed` from the hero and
  popular-courses sections — the single most common cause of scroll jank, especially
  on mobile. The homepage's premium parallax effect (transform-based, `requestAnimationFrame`,
  passive scroll listener) was already implemented correctly and untouched.
- Fixed a broken image reference (`contact-student.png`, which never existed) that was
  causing a guaranteed failed request on every page load.

**If you edit `css/style.css`, `css/assistant.css`, or any `js/*.js` file**, re-minify
before deploying:

```bash
npm install -g clean-css-cli terser
cleancss -o css/style.min.css css/style.css
cleancss -o css/assistant.min.css css/assistant.css
terser js/main.js -c -m --comments false -o js/main.min.js
terser js/portal.js -c -m --comments false -o js/portal.min.js
terser js/assistant.js -c -m --comments false -o js/assistant.min.js
terser js/chat.js -c -m --comments false -o js/chat.min.js
```

## Image Compression Script (optional)

`scripts/compress_images.py` converts a fixed list of large source images to WebP. Requires Python and Pillow:

```bash
pip install Pillow
python3 scripts/compress_images.py
```

This is a one-off maintenance utility, not part of the site runtime.

## Automatic Registration Submission (Free Backend)

`pages/register-msce-igsce.html` and `pages/register-professional-development.html` submit
directly to a free **Google Apps Script** backend (`backend/Code.gs`) when the applicant
clicks Submit. It:

1. Logs the application to a Google Sheet (your applicant database).
2. Generates a combined application + invoice PDF.
3. Emails that PDF automatically to NZERU and to the applicant — no manual step required.
4. Saves the uploaded payment receipt to Google Drive and links it in the Sheet/email.

**Setup (one-time, ~10 minutes, completely free):** follow the numbered steps at the top of
`backend/Code.gs`, then paste your deployed Web App URL into `NZERU_BACKEND_URL` near the top
of `js/main.js`. Until that URL is set, submissions fall back to opening a pre-filled email
draft that the applicant must finish manually — the site still works, it's just not automatic.

Free-tier limits: Gmail on a personal account sends up to 100 emails/day (each submission uses
1–2 of that quota) — comfortably enough for a small school's registration volume, with a
one-line change to a Workspace account (1,500/day) if you ever outgrow it.

## Deployment


This is a static site, so it deploys as-is to any static host. For GitHub Pages:

1. Push this repository to GitHub.
2. In the repo settings, enable **Pages** → deploy from the `main` branch, root folder.
3. The site will be available at `https://<username>.github.io/<repo-name>/`.

Note: internal links currently reference paths like `pages/about.html` and `index.html`; verify these resolve correctly under your chosen Pages base path before going live.

## License

See [LICENSE](LICENSE).
