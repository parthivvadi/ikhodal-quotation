# iKhodal Creation — Quotation Studio

A quotation builder for wedding & event photography / films. Studio staff pick a package,
add event days (date, time, venue, team), choose deliverables, and share a branded A4
quotation as a PDF.

- English / ગુજરાતી / हिंदी for both the app and the quotation
- Prices calculate automatically from the rate card (Settings → Rate card), or staff type a package price
- Quotations are saved in the browser; use Settings → Backup to move or keep them safe

## Run locally

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build in dist/
```

## Publish on GitHub Pages

1. Create a public repository and upload this folder's contents to the `main` branch
   (from the browser: **Add file → Upload files**). Leave out `node_modules` and `dist`:
   GitHub builds the site itself.
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Make sure `.github/workflows/deploy.yml` is in the repository (it is hidden in Finder;
   it can also be added with **Add file → Create new file**).
4. Every change to `main` builds and publishes the site to
   `https://<username>.github.io/<repository>/` (progress in the **Actions** tab).

The app uses hash URLs (`#/q/...`) and relative asset paths, so it works from any
repository name or a custom domain without extra configuration.

## Where things live

| What | File |
| --- | --- |
| Sample prices, packages, event types, default terms & studio details | `src/lib/defaults.ts` |
| All interface & quotation text (EN / GU / HI) | `src/lib/i18n.ts` |
| Price calculation | `src/lib/pricing.ts` |
| A4 quotation layout | `src/doc/QuoteDocument.tsx`, `src/styles/doc.css` |
| Logo files | `public/brand/` |

Changes made in the app's Settings are stored in that browser and take priority over the
defaults in `defaults.ts`.
