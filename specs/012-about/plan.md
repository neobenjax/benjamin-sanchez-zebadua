# Implementation plan: About page (SIDE-56)

**Spec**: [spec.md](./spec.md) | **Tasks**: [tasks.md](./tasks.md) | **Date**: 2026-12-08 | **Author of code**: Benjamin (`neobenjax`)

**Stack**: Next.js 16 App Router, React 19, TypeScript 5, Vitest 4 + RTL + vitest-axe, Playwright 1.65.1, pixel-perfect-gate (Linux CI). Styles are tokens only.
**Constitution gates**: I test-first, II pixel-gate on Linux, III tokens only, V anti-slop + plain voice, VI honest content, VII a11y.

## Approach

- Copy and data are in `src/data/about.ts`. Production copy uses only facts already in the repo, and most of it is imported (the role and the headline and support lines from `src/data/site.ts`, the post 003 title from the article itself). Nothing about Benjamin's life is added without his confirmation (`docs/content/sources.md`).
- Anything unconfirmed is an entry in `ABOUT_DRAFTS`: a labelled slot plus the question for Benjamin. `showAboutDrafts()` hides them when `VERCEL_ENV` is `production`, like `visibleWhy` does for project why lines (D-050). The pixel-gate and e2e builds do not set `VERCEL_ENV=production`, so they see the drafts.
- The photo is post 003's cover through a `<picture>` with the `.webp` twin, the same pattern as article pages, with the exact alt text Benjamin chose (Q-B1). A test compares it with the post's front matter.
- All six approved hobby illustrations are committed as WebP files under `public/art/about-<id>.webp` (plus a 640 px size) and rendered on `/about` (D-059, approved by Benjamin on Dec 8-9, 2026), while unconfirmed copy stays in hidden drafts.
- `src/lib/voiceLint.ts` is the copy lint (FR-004). A test keeps its banned list identical to `docs/design/voice-and-tone.md`.

## Files

- `src/lib/voiceLint.ts`, `src/data/about.ts`, `src/app/about/page.tsx`, `src/app/about/about.css`.
- `pixel-gate/pixel-gate.config.json`: report-only `about` route.
- Tests: `src/test/v2/voiceLint.test.ts`, `src/test/v2/aboutPage.test.tsx`, `e2e/about.spec.ts`, `scripts/pixel-gate/config.test.mjs`.

## Verification

- `pnpm lint`, `pnpm lint:css`, `pnpm lint:docs`, `pnpm typecheck`, `pnpm test`, `pnpm build && pnpm test:e2e`. A production-mode build (`VERCEL_ENV=production`) must show no draft text in the HTML. No home reference changes.
