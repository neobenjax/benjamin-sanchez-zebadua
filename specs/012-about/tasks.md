# Tasks: About page (SIDE-56)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin before the copy is final.

- [x] **T1201** [test] `src/test/v2/voiceLint.test.ts`: banned words match `docs/design/voice-and-tone.md`, whole-word and case-insensitive matching, em dash, "Product Manager" (FR-004).
- [x] **T1202** [test] `src/test/v2/aboutPage.test.tsx` (`us-020-ac1`): one h1, voice lint over the page in production, preview and unset, alt text on every image, exact photo alt and files, no images but the photo in production, headings and hobbies, link to post 003, no quotes, drafts absent in production and labelled elsewhere, axe in both modes.
- [x] **T1203** [test] `e2e/about.spec.ts`: photo loads with its alt text, drafts are labelled, no horizontal overflow, zero axe violations. `e2e/pages.spec.ts` already checks status, h1, nav and links for `/about`.
- [x] **T1204** [test] `scripts/pixel-gate/config.test.mjs`: the `about` route is report-only.
- [x] **T1205** [impl] `src/lib/voiceLint.ts`, `src/data/about.ts`, `src/app/about/page.tsx`, `src/app/about/about.css`.
- [x] **T1206** [impl] report-only pixel-gate route `about` (`blocking: false`, `maxDiff: 0.5`). No reference image is committed, same as the other non-home routes.
- [ ] **T1207** [decide] Q-D1 to Q-D5 in `docs/content/open-questions.md`: the Mexico to Canada lines, how I work, hobby lines, illustrations approach, indexing.
- [ ] **T1208** [later] Hobby illustrations, once Benjamin chooses reuse or a new Antigravity set (Q-D4). Any new image needs his approval before it ships.
