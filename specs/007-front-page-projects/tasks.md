# Tasks: Top-6 projects, why I built them (SIDE-47)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin or Cody before merge.

- [x] **T701** [test] `frontPage.test.tsx` > ProjectIndex: 6 items, GitHub-only hrefs, CanData "In progress" with no vercel.app, mindbubble without a link, draft lines visibly marked.
- [x] **T702** [impl] `src/data/projects.ts` and `ProjectIndex.tsx` (numbered editorial rows, 1px rules, no cards).
- [x] **T703** [test] us-011-ac2: when `VERCEL_ENV === "production"`, draft why-lines are not rendered (unit test on a `visibleWhy()` helper). Previews keep the "draft" tag.
- [x] **T704** [test] us-011-ac3: GitHub fallback loader with mocked fetch failure returns the committed metadata and does not throw.
- [ ] **T705** [decide] Order and selection are open question Q-01; the reference order is CanData, eval-tools, companion, nudgenode, skills, mindbubble.
