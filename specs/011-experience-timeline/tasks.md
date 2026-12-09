# Tasks: Experience timeline (SIDE-55)

Scope: User Story 1 (US-019, `/experience`). Decision: D-056.

Order: every `test` task before the `impl` task it covers.

- [x] **T1101** [test] `src/test/v2/experienceSchema.test.ts` and `src/test/fixtures/experience/*.yaml`: unit tests for `ExperienceFileSchema` strictness, date formats, https-only links, required `confirm` on achievements, and duplicate role ids.
- [x] **T1102** [test] `src/test/v2/experienceRules.test.ts` (`us-019-ac2`): unit tests for rules R1 to R8 (`"Product Manager"` ban, BBVA and CanData exact titles, AI tool allowlist, French level, confirmed-number source requirement, voice lint, unique ids and date ordering) and `ExperienceValidationError` formatting.
- [x] **T1103** [test] `src/test/v2/experienceLoad.test.ts` (`us-019-ac1`, `us-019-ac3`): unit tests for YAML syntax error wrapping, `loadExperience`, `sortRoles`, `formatRoleDates`, `formatActingDates`, `showUnconfirmed`, `buildTimeline` filtering `confirm: false` outside development, and whole-file replacement (`valid-a.yaml` vs `valid-b.yaml`).
- [x] **T1104** [test] `src/test/v2/experienceTimeline.test.tsx`, `src/test/v2/experienceData.test.ts`, and `src/test/v2/pages.test.tsx`: RTL + vitest-axe tests for `ExperienceTimeline`, `ExperiencePage`, empty state, `<details>` omission, development flag, and real `content/experience/experience.yaml`.
- [x] **T1105** [test] `e2e/experience.spec.ts` and `scripts/pixel-gate/config.test.mjs`: Playwright e2e test for `/experience` (headings, `<details>` click and keyboard toggle, 390px no-overflow, reduced-motion, `?pg=1`, fallback visibility) and report-only pixel-gate route check.
- [x] **T1106** [impl] `src/lib/experience/schema.ts`, `src/lib/experience/rules.ts`, and `src/lib/experience/load.ts`: implement Zod schema, rules R1 to R8, loader, sorting, date formatting, and timeline view model builder (D-056).
- [x] **T1107** [impl] `src/components/v2/ExperienceTimeline.tsx`, `src/app/experience/experience.css`, `src/app/experience/page.tsx`, and `content/experience/experience.yaml`: implement server component, token-only CSS with progressive-enhancement Story Mode rail, route page, and committed YAML.
- [x] **T1108** [impl] `pixel-gate/pixel-gate.config.json`, `docs/decision-log.md`, `docs/content/open-questions.md`, `docs/content/sources.md`, and `specs/011-experience-timeline/{spec,plan,tasks}.md`: register report-only `experience` gate route and record D-056 and Q-D0 to Q-D6.
- [x] **T1109** [test+impl] Review fix round (tests first): `src/test/v2/experienceCss.test.ts`, `experienceTimeline.test.tsx`, `experienceLoad.test.ts`, `experienceRules.test.ts`, `pages.test.tsx`, `e2e/experience.spec.ts`, `experience.css`, `ExperienceTimeline.tsx`, `schema.ts`, `rules.ts`, `load.ts`, `docs/decision-log.md` (D-056), `content/experience/experience.yaml`, and `specs/011-experience-timeline/{plan,tasks}.md`.
