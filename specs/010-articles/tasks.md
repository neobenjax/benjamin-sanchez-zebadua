# Tasks: Articles (SIDE-52 first, SIDE-53 next)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin before merge.

## SIDE-52 Articles index with revamped older posts (US-016)

- [x] **T1001** [test] `articlesIndex.test.ts`: newest first, older site posts last, drafts and `needs-verification` excluded, LinkedIn cards dedupe by URL, js front matter never runs (us-016-ac1).
- [x] **T1002** [test] `pages.test.tsx` and `e2e/articles.spec.ts`: one row per entry in order, links resolve, LinkedIn rows open safely, source named in plain text, no licdn URL (SC-001).
- [x] **T1003** [impl] `loadArticleIndex`, `articleHref`, `/articles` page and `articles.css`.
- [x] **T1004** [impl] Revamp the older site posts that are ready: front matter only (`summary`, `source: site`), 002 and 003 moved to `content/articles/`.
- [x] **T1005** [decide] Q-A1 to Q-A8 in `docs/content/open-questions.md`: held-back posts, title and voice items, dates.
- [x] **T1006** [impl] report-only pixel-gate `articles` route (`blocking: false`, `maxDiff: 0.5`). References still need a later CI capture.

## SIDE-53 Article page with local media and canonical link (US-017)

- [x] **T1010** [test] Unit and e2e tests: local media only (no licdn, no hotlinked image), every image exists with a webp twin, alt text rules, one h1, no dates, canonical and Open Graph, 308 from `/entry` (us-017-ac1, SC-001, SC-002).
- [x] **T1011** [impl] `/articles/[slug]`, `articleHref` switch, `/entry/[slug]` 308 redirect (FR-007).
- [x] **T1012** [impl] report-only pixel-gate route `article-002`. References still need a later CI capture.
- [x] **T1013** [impl] `/insights` 308 to `/articles` (D-049, Q-B3); retire the `insights` gate route, smoke route and a11y ratchet entry.
- [ ] **T1015** [decide] Q-B1 (003 cover alt text), Q-B2 (quote attribution), Q-B4 (002's "Filter my Insights" line).
- [ ] **T1014** [later] Video with a poster frame (Q-05) and quote attribution (us-017-ac2) once imported posts need them.
