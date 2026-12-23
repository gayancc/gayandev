# Gayan Ranasinghe — Portfolio

The redesigned portfolio is a static site deployed with Firebase Hosting.

## Repository layout

- `site/` — production files served by Firebase Hosting (plain HTML, no build step)
  - `site/assets/` — images, fonts and scripts; file names carry a version (`-v1`) and are
    cached for a year, so give a changed file a new version in its name
  - `site/assets/js/` — GSAP 3.15.1 with ScrollTrigger and SplitText, self-hosted. The
    page loads them only while motion is on.
  - `site/assets/js/asbuilt-v1/` — the page's own ES modules. They import one another by
    relative path, so after a deployed module changes, copy the folder to `asbuilt-v2/`
    and update the `asbuilt-v1` references in `site/index.html` (module preloads, the
    boot script in `<head>`, and the module `<script>` at the end)
  - `site/404.html` — served with HTTP 404 for unknown paths
  - `site/robots.txt`, `site/sitemap.xml` — crawler files
- `V2/` — editable design source, deployment bundle, and source assets
- `.github/workflows/` — Firebase live and pull-request preview deployments

## Local preview

Serve the `site` directory with any static HTTP server. No install or build step
is required.

```sh
python -m http.server 4173 --directory site
```

Then open `http://localhost:4173`.

## Motion

The home page is complete and readable without animation. The motion layer
(`asbuilt-v1/motion.js`) runs only when all of these hold:

- the system does not ask for reduced motion
- the visitor has not turned it off with the Motion switch (saved as `gd-motion`
  in `localStorage`)
- Save-Data is off, or the visitor has switched motion on

If a scroll scene fails while it is being built, the page falls back to the static
version for that visit.

## Deployment

Pushes to `main` or `master` deploy `site/` to the live Firebase Hosting channel.
Pull requests from branches in this repository receive Firebase preview channels.

The GitHub repository must retain the
`FIREBASE_SERVICE_ACCOUNT_VCARDGAYANDEV` Actions secret.

Cloudflare can serve the same `site/` folder through Workers Builds, configured by
`wrangler.jsonc` and `site/_headers`. Change response headers in both `_headers` and
`firebase.json`.
