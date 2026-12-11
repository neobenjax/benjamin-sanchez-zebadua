# Tasks: Hero in my words (SIDE-45)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin or Cody before merge.

- [x] **T451** [test] `frontPage.test.tsx` > Hero: one h1 = value-prop #2, support = #1, `mailto:` link to the contact email, LinkedIn URL, CV slot is not a link while `SITE.cv` is null (us-009-ac1, ac2).
- [x] **T452** [test] Copy lint over `src/data/*`: no em dash, banned-word list from voice-and-tone.md, no "Product Manager", no licence names, no engagement words (us-009-ac3).
- [x] **T453** [impl] `src/data/site.ts` (copy + `cv: null` with TODO SIDE-57) and `src/components/v2/Hero.tsx` with the `mood-code` plate.
- [ ] **T454** [decide] Copy location (D-024, proposed): typed data files in `src/data/` instead of `content/`, so tests import them directly. Update the spec wording if accepted.
- [x] **T455** [test] `cvButton.test.tsx`: `SITE.cv` is `{ href, status }` and defaults to todo; no CV link while todo, with nothing in the slot (us-021-ac1); a ready config renders a download link to the file in `public/` (us-021-ac2); unsafe hrefs are rejected; a guard fails if any tracked file or config names the employer a tailored CV was written for (SIDE-57, D-058).
- [x] **T456** [impl] `src/lib/cv.ts` (`resolveCvLink`), `cv: { href, status }` in `src/data/site.ts`, and the `cv` prop on `Hero.tsx` (SIDE-57, D-058).
- [x] **T457** [decide] Hide the todo text instead of showing "CV available soon" (D-018 vs D-025): Benjamin chose hidden on 2026-12-08, recorded in D-058. The home and home-fold references were refreshed from CI for this change.
- [x] **T458** [impl] Move CV to `private/cv/benjamin-cv.pdf` served by `POST /api/cv` behind Vercel BotID Basic, button-only download (`CvDownloadButton`), `CvConfig` `{ status }`, `noindex`/`no-store` headers, and `/api/` disallowed in `robots.ts` (SIDE-62, D-091).
- [x] **T459** [impl] Set `SITE.cv` to `{ status: 'ready' }` in `src/data/site.ts` so the Download CV button shows on the home page, and update unit and E2E tests (SIDE-62, D-092).
