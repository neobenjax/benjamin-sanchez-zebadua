# Tasks: Articles (SIDE-52 first, SIDE-53 next)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin before merge.

## SIDE-52 Articles index with revamped older posts (US-016)

- [x] **T1001** [test] `articlesIndex.test.ts`: newest first, older site posts last, drafts and `needs-verification` excluded, LinkedIn cards dedupe by URL, js front matter never runs (us-016-ac1).
- [x] **T1002** [test] `pages.test.tsx` and `e2e/articles.spec.ts`: one row per entry in order, links resolve, LinkedIn rows open safely, source named in plain text, no licdn URL (SC-001).
- [x] **T1003** [impl] `loadArticleIndex`, `articleHref`, `/articles` page and `articles.css`.
- [x] **T1004** [impl] Revamp the older site posts that are ready: front matter only (`summary`, `source: site`), 002 and 003 moved to `content/articles/`.
- [ ] **T1005** [decide] Q-A1 to Q-A8 in `docs/content/open-questions.md`: held-back posts, title and voice items, dates.
- [x] **T1006** [impl] report-only pixel-gate `articles` route (`blocking: false`, `maxDiff: 0.5`). References still need a later CI capture.

## SIDE-53 Article page with local media and canonical link (US-017)

- [ ] **T1010** [test] Unit test that fails on licdn URLs and checks quote attribution (us-017-ac1, us-017-ac2).
- [ ] **T1011** [impl] `/articles/[slug]`, switch `articleHref`, `/entry/[slug]` 308 redirect (FR-007).
