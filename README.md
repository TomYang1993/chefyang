# ChefYang.fun

Tom Yang’s personal projects. Cloudflare serves the static site from `public/` and
runs `src/worker.mjs` for SmartDock feedback. No frontend build or runtime
dependencies are required. The homepage uses Josh Puckett’s Allo variable font,
distributed with its [SIL Open Font License](public/fonts/allo/OFL.txt).

## Preview and verify

Use Node 24 and Wrangler 4. Local D1 data stays under the ignored .wrangler directory.

```sh
npm test
npx wrangler d1 migrations apply smartdock-feedback --local
npm run dev
```

## Feedback

`POST /api/smartdock/feedback` saves a private message with an optional reply address.
There is no notification email or public read endpoint. The Worker uses the IP for
rate limiting and excludes it from D1. Treat message contents as untrusted text.

Read the feedback table in Cloudflare D1 or use the authenticated CLI.

```sh
npx wrangler d1 execute smartdock-feedback --remote --command "SELECT id, created_at, message, reply_email FROM feedback ORDER BY id DESC LIMIT 50"
```

## Publish

Apply new migrations with `npx wrangler d1 migrations apply smartdock-feedback --remote`
before deploying the chefyang Worker with `npm run deploy`. Keep the chefyang.fun
custom domain attached to the Worker.

## SmartDock releases

Keep the pinned DMG links in `public/smartdock/index.html` aligned with the release
and update `public/smartdock/appcast.xml` with the signed Sparkle feed. GitHub Releases
hosts the actual DMG and ZIP files, including prereleases. Publish those first.
Older apps still check the original GitHub Pages appcast, so publish the same signed
entries in TomYang1993/smartdock. Only its landing page redirects here.
