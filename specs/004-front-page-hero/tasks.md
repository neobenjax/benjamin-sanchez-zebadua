# Tasks: Hero in my words (SIDE-45)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin or Cody before merge.

- [ ] **T451** [test] `frontPage.test.tsx` > Hero: one h1 = value-prop #2, support = #1, `mailto:benjaminsz.work@gmail.com`, LinkedIn URL, CV slot is not a link while `SITE.cv` is null (us-009-ac1, ac2).
- [ ] **T452** [test] Copy lint over `src/data/*`: no em dash, banned-word list from voice-and-tone.md, no "Product Manager", no licence names, no engagement words (us-009-ac3).
- [ ] **T453** [impl] `src/data/site.ts` (copy + `cv: null` with TODO SIDE-57) and `src/components/v2/Hero.tsx` with the `mood-code` plate.
- [ ] **T454** [decide] Copy location (D-024, proposed): typed data files in `src/data/` instead of `content/`, so tests import them directly. Update the spec wording if accepted.
