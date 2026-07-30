# Gayan Ranasinghe — Portfolio ("Compile / Traverse")

## What's in here

- `dist/index.html` — **the site.** Fonts, portrait, and all scripts are inlined.
  `dist/CV-GAYAN.pdf` is the résumé linked by the site. Serve the directory with
  any static HTTP server; there is no build step or dependency install.
- `Gayan Ranasinghe Portfolio v2.dc.html` — the editable source.
- `Gayan Ranasinghe Portfolio.dc.html` — the earlier v1 direction, kept for reference.
- `public/images/me.jpg` — portrait.
- `github.md` — provenance: which repo/CV each section's content came from.

## Deploying to gayancc/gayandev (Firebase Hosting)

The production copy lives in the repository's `site/` directory. Firebase Hosting
serves that directory directly, and the GitHub Actions workflows deploy it without
an npm install or framework build.

After editing and regenerating the design bundle, copy `dist/index.html` and
`dist/CV-GAYAN.pdf` into `site/` before committing.

## Notes

- Two references stay online rather than inlined: the Stack Exchange flair badge
  (a live-generated image) and an inline SVG noise filter. Both work as-is when served.
- The design falls back to a plain vertical layout — no canvas, no cursor, no
  horizontal rail — under `prefers-reduced-motion` or on narrow viewports.
- Editable source is a Design Component; regenerate `dist/index.html` after any edit.
