# Tasks: Latest 3 posts, no dates (SIDE-48)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin or Cody before merge.

- [ ] **T801** [test] `frontPage.test.tsx` > LatestWriting: 3 articles, no 2026-11-17, no dates or "ago", LinkedIn URLs.
- [ ] **T802** [impl] `src/data/posts.ts`, `LatestWriting.tsx`, images in `public/writing/*.webp` (from local copies, never licdn URLs).
- [ ] **T803** [test] us-012-ac1/ac2: content loader test: given 4 articles, returns the newest 3; `authorship: needs-verification` is excluded. Needed once SIDE-53 adds `content/articles/`.
