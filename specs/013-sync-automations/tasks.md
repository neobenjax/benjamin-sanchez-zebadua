# Tasks: Sync automations

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin before merge.

## SIDE-54 Site-first publishing: article URL to LinkedIn teaser draft (US-018)

- [x] **T1301** [test] `scripts/linkedin-teaser.test.mjs`: input rules, draft text, provenance, voice lint, `--out` and `--dry-run`, real articles, no network, not in a workflow (us-018-ac2).
- [x] **T1302** [impl] `scripts/linkedin-teaser.mjs` and `pnpm teaser:draft`.
- [x] **T1303** [docs] `docs/content/linkedin-teaser.md`, D-051.
- [ ] **T1304** [decide] Q-C1: teaser wording and whether to build the workflow for AC-1.
- [ ] **T1305** [later] Workflow on merge to main that opens a `linkedin-teaser` issue (us-018-ac1), and the pos-t-er handoff through Fatha.

## SIDE-58 Scheduled GitHub projects sync opens a PR (US-022)

- [x] **T1306** [test] `scripts/projects/sync-readmes.test.mjs` and `scripts/projects/sync-github-workflow.test.mjs` (`us-022-ac1`, `us-022-ac2`).
- [x] **T1307** [impl] Idempotent `scripts/projects/sync-readmes.mjs`, `pnpm sync:github`, and `.github/workflows/sync-github-projects.yml`.
- [x] **T1308** [docs] `docs/devops/ci-cd.md`, `docs/devops/secrets.md`, `docs/content/open-questions.md` (Q-GH1..Q-GH4), `docs/decision-log.md` (D-060), `specs/013-sync-automations/spec.md`, `src/data/projects.ts` comment.
