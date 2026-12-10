# CV download hardening (SIDE-62, D-091)

Requested by Benjamin on 2026-12-10 after hiding the contact email elsewhere on the site. The CV PDF is the only place on the site allowed to show his real email, so it must not sit as a public static file or appear as a direct link in HTML.

## How it works

```
Visitor click on <button type="button"> ("Download CV")
  |
  v
CvDownloadButton ("use client")
  |-- lazily loads botid/client/core on mount (init once, module-level promise)
  |-- awaits init, then fetch(POST /api/cv)
  v
POST /api/cv (src/app/api/cv/route.ts, force-dynamic, nodejs)
  |-- checks Sec-Fetch-Site === "same-origin" (if present) and Origin host === Host (if present)
  |-- checks CV_GUARD_BYPASS (local/test only; disabled whenever VERCEL/VERCEL_ENV/VERCEL_URL is set)
  |-- calls checkBotId() from botid/server (Basic check level, fail closed on error)
  v
200 application/pdf (Content-Disposition: attachment, private, no-store, X-Robots-Tag: noindex, nofollow)
  |
  v
Client reads blob -> URL.createObjectURL -> temporary <a download> click -> URL.revokeObjectURL
```

GET and HEAD on `/api/cv` return 404 with `Cache-Control: private, no-store, max-age=0` and `X-Robots-Tag: noindex, nofollow`. `robots.ts` disallows `/api/`, and `sitemap.ts` never lists the CV or `/api/`.

## File layout

- `private/cv/benjamin-cv.pdf`: private CV PDF outside `public/` (not served statically).
- `src/lib/cv.ts`: client-safe constants (`CV_ROUTE`, `CV_DOWNLOAD_NAME`), `CvConfig` (`{ status }`), and `isCvReady`.
- `src/lib/cvServer.ts`: server-only file reader (`CV_PRIVATE_PATH`, `readCvFile`).
- `src/lib/cvGuard.ts`: server-only request and BotID guard (`isGuardBypassAllowed`, `isCvRequestAllowed`).
- `src/app/api/cv/route.ts`: dynamic Node.js route handler (`POST`, `GET`, `HEAD`).
- `src/components/CvDownloadButton.tsx`: client button component with lazy BotID initialization and blob download.
- `next.config.ts`: `outputFileTracingIncludes` for `/api/cv` (`./private/cv/**/*`) and `X-Robots-Tag: noindex, nofollow` header.

## Dev and test bypass

`isGuardBypassAllowed()` returns `true` only when `CV_GUARD_BYPASS === '1'` AND `VERCEL`, `VERCEL_ENV`, and `VERCEL_URL` are all unset or empty. Vercel sets these variables at runtime in production and preview deployments, so a stray `CV_GUARD_BYPASS` variable on Vercel cannot enable the bypass.

In `next dev` (`NODE_ENV=development`), `checkBotId()` already treats requests as human, so local development works without the flag. Under `next start` outside Vercel (such as Playwright E2E), `checkBotId()` throws because Vercel headers/challenges are absent, so `playwright.config.ts` passes `CV_GUARD_BYPASS: '1'` for the test server.

## Swap steps

The Download CV button is already published (`SITE.cv.status` is `'ready'`, D-092). Swapping the PDF is a one-file change:

1. Replace `private/cv/benjamin-cv.pdf` and keep the exact same filename.
2. Change nothing else: no code changes and no test changes.
3. Open the PR.

Note: to hide the button on the home page, set `SITE.cv.status` back to `'todo'` in `src/data/site.ts` (that changes the home page pixels, so refresh pixel references from CI captures only with Benjamin's OK).

## What it stops and what it does not

Stops:
- Direct static URL downloads (`/benjamin-cv.pdf` returns 404).
- Simple scrapers using `curl`, `GET`, or `HEAD` requests.
- Indexing of `/api/cv` by search engines (`robots.txt` disallow and `X-Robots-Tag: noindex, nofollow`).
- Cross-site requests (`Sec-Fetch-Site` and `Origin` checks).

Does not stop:
- A human opening the downloaded PDF and copying the contact email.
- Headless browsers or automation that pass Vercel BotID Basic checks.
- Visitors with JavaScript disabled (they get no download).

### Basic vs Deep Analysis

This implementation uses Vercel BotID **Basic** (`checkBotId()` with no `deepAnalysis` option):
- **Basic**: Free on all Vercel plans and requires no dashboard setup.
- **Deep Analysis**: Requires a Vercel Pro plan and costs $1 per 1,000 `checkBotId` calls. Enabling it requires a Vercel dashboard step (Project -> Firewall -> Rules -> Enable Vercel BotID Deep Analysis), and both the server `checkBotId` call and client `initBotId` call must then specify matching `checkLevel: 'deepAnalysis'`.

## Verification

Against a local `next start` server without `CV_GUARD_BYPASS=1`:
```bash
curl -i http://127.0.0.1:3199/benjamin-cv.pdf
# Expected: 404

curl -i http://127.0.0.1:3199/api/cv
# Expected: 404 with X-Robots-Tag: noindex, nofollow and Cache-Control: private, no-store, max-age=0

curl -i -X POST http://127.0.0.1:3199/api/cv
# Expected: 403 Forbidden (fail closed outside Vercel)
```

Against `CV_GUARD_BYPASS=1 pnpm start --port 3199`:
```bash
curl -s -D - -o /dev/null -X POST http://127.0.0.1:3199/api/cv
# Expected: 200 OK, Content-Type: application/pdf, Content-Disposition: attachment; filename="Benjamin-Sanchez-Zebadua-CV.pdf",
# Cache-Control: private, no-store, max-age=0, X-Robots-Tag: noindex, nofollow, X-Content-Type-Options: nosniff
```
