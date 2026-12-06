# Tasks: Sync automations

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin before merge.

## SIDE-54 Site-first publishing: article URL to LinkedIn teaser draft (US-018)

- [x] **T1301** [test] `scripts/linkedin-teaser.test.mjs`: input rules, draft text, provenance, voice lint, `--out` and `--dry-run`, real articles, no network, not in a workflow (us-018-ac2).
- [x] **T1302** [impl] `scripts/linkedin-teaser.mjs` and `pnpm teaser:draft`.
- [x] **T1303** [docs] `docs/content/linkedin-teaser.md`, D-051.
- [ ] **T1304** [decide] Q-C1: teaser wording and whether to build the workflow for AC-1.
- [ ] **T1305** [later] Workflow on merge to main that opens a `linkedin-teaser` issue (us-018-ac1), and the pos-t-er handoff through Fatha.
