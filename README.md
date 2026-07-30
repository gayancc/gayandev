# Gayan Ranasinghe — Portfolio

The redesigned portfolio is a static site deployed with Firebase Hosting.

## Repository layout

- `site/` — production files served by Firebase Hosting
- `V2/` — editable design source, deployment bundle, and source assets
- `.github/workflows/` — Firebase live and pull-request preview deployments

## Local preview

Serve the `site` directory with any static HTTP server. No install or build step
is required.

```sh
python -m http.server 4173 --directory site
```

Then open `http://localhost:4173`.

## Deployment

Pushes to `main` or `master` deploy `site/` to the live Firebase Hosting channel.
Pull requests from branches in this repository receive Firebase preview channels.

The GitHub repository must retain the
`FIREBASE_SERVICE_ACCOUNT_VCARDGAYANDEV` Actions secret.
