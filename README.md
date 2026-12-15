# MetroGo SA — Public Schedule & Privacy Feed (`metrogo-sa-data`)

This repository contains **only** the automated Adelaide Metro GTFS timetable builder and the MetroGo SA Privacy Policy — keeping all mobile application source code completely private.

## Live URLs (Once GitHub Pages Is Enabled)
- **Timetable Feed Base URL:** `https://synduction.github.io/metrogo-sa-data/gtfs`
- **Privacy Policy URL:** `https://synduction.github.io/metrogo-sa-data/privacy-policy.html`

## Quick Setup
1. Create a public GitHub repository named `metrogo-sa-data` under `Synduction`.
2. Push the files in this folder (`scripts/build-gtfs.js`, `public/privacy-policy.html`, `.github/workflows/update-gtfs.yml`, and this `README.md`) to `main`.
3. In GitHub → **Settings → Pages**, change **Source** to **GitHub Actions**.
4. Open **Actions → Update Adelaide Metro GTFS & Pages → Run workflow** once to publish immediately (from then on it runs automatically every night at 3:00 AM ACST).

*Note: Before publishing to Google Play / App Store, edit `support@metrogo-sa.example` inside `public/privacy-policy.html` to your support email address.*
