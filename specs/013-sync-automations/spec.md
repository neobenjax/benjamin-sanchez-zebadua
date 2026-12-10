# Feature Specification: Sync automations
**Feature Branch**: `feat/013-sync-automations`
**Milestone**: M2/M4
**Created**: 2026-12-04
**Status**: Draft (foundations PR)
**Input**: Live top-6 from GitHub, LinkedIn posts via pos-t-er, experience via Jobber, Linear sync approved.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Site-first publishing: article URL to LinkedIn teaser draft (US-018, Priority: P3)

As Benjamin, the site owner, I want pos-t-er to draft a LinkedIn teaser that links back when I publish an article, so that LinkedIn sends readers to my site.

On merge of a new article to main, a workflow opens a GitHub issue labelled linkedin-teaser with the canonical article URL. pos-t-er picks it up, writes a teaser that links back, and saves it as a LinkedIn draft for my review. Nothing is posted automatically. Link-in-first-comment only with my go-ahead after I publish.

**Independent Test**: Workflow dry-run test with a fixture article.

**Acceptance Scenarios**:
1. **Given** a new article is merged to main, **When** the publish workflow runs, **Then** a linkedin-teaser issue with the canonical URL is opened  
   _id: `us-018-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** pos-t-er prepared a teaser, **When** it finishes, **Then** the post is a draft and Benjamin publishes it himself  
   _id: `us-018-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### User Story 2 - Scheduled GitHub projects sync opens a PR (US-022, Priority: P2)

As Benjamin, the site owner, I want project metadata and READMEs refreshed automatically, so that the top-6 stays live without manual edits.

Scheduled Action (and pnpm sync:github) pulls repo metadata + README for curated projects, writes content/projects/*, opens a PR into version2/main.

Implementation: `pnpm sync:github` (`scripts/projects/sync-readmes.mjs`) supports `--dry-run` (or `SYNC_DRY_RUN=1`) and `--summary <path>` (writes a short Markdown list of updated slugs with `owner/repo` and 7-char sha, plus an `override.md` re-check note, and never README text), and stores `committedAt` (head commit date) in `meta.json` for "Updated <date>" display on project cards and pages. `.github/workflows/sync-github-projects.yml` runs every two weeks (weekly Mondays 09:17 UTC cron gated by `scripts/projects/biweekly-gate.mjs`) and on `workflow_dispatch` (`dry_run` input, always runs), committing only `content/projects/` to `bot/sync-github-projects` and opening or updating a PR into `version2` with the built-in `GITHUB_TOKEN`. Known limits: the schedule is dormant until this workflow is merged to the default branch (`main`) at launch, the repo setting allowing Actions to create PRs must be enabled, built-in token PRs do not start CI until closed and reopened, and bot commits are unsigned until squash-merged.

**Independent Test**: Sync script unit tests with mocked API.

**Acceptance Scenarios**:
1. **Given** a curated repo changed its README, **When** the sync runs, **Then** a PR is opened with only that README diff  
   _id: `us-022-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** nothing changed, **When** the sync runs, **Then** no PR is opened  
   _id: `us-022-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### User Story 3 - Experience and posts land through PRs from Jobber and pos-t-er (US-023, Priority: P3)

As Benjamin, the site owner, I want Jobber and pos-t-er to update experience.yaml and articles via PRs, so that content stays current and reviewed.

Documented contract (paths, schema, PR template) for the bot owners; CI validates their PRs with the same schemas.

**Status**: Intake contract, `content-intake` CI job, PR guard (`scripts/content/pr-guard.mjs`), and PR template implemented (D-064); see [content-pr-contract.md](../../docs/content/content-pr-contract.md).

**Independent Test**: Schema CI job.

**Acceptance Scenarios**:
1. **Given** a PR changes experience.yaml, **When** CI runs, **Then** schema and wording rules are checked  
   _id: `us-023-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### User Story 4 - Linear sync from PR keys (US-024, Priority: P3)

As Benjamin, the site owner, I want PRs that mention SIDE-xx to move the story status, so that Linear reflects real progress.

linear-sync.yml with the LINEAR_API_KEY secret: opened/reopened (non-draft) and ready_for_review -> In Review, approved -> Approved, merged -> Done. The workflow checks out the PR base commit (`persist-credentials: false`) so it always runs the base branch's script (skipping cleanly if the script does not yet exist there). Bare `SIDE-<n>` keys are trusted in the PR title and branch; in the PR body, keys count only after a linking word (`close`/`closes`/`closed`, `fix`/`fixes`/`fixed`, `resolve`/`resolves`/`resolved`). The secret is read into a step-level `env:` value and checked inside the script (print a notice and exit 0 when it is empty). Do not put `secrets.*` in a job-level `if:`: GitHub rejects that expression, so the workflow fails before it starts with zero jobs (this is what happens in eval-tools today).

**Independent Test**: Dry-run mode test of the script.

**Acceptance Scenarios**:
1. **Given** a PR body contains a story key such as `SIDE-<n>`, **When** the PR is opened, **Then** that issue moves to In Review  
   _id: `us-024-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Missing secret: the step prints a notice and exits 0, so the PR check stays green. The check lives in the step (`env: LINEAR_API_KEY: ${{ secrets.LINEAR_API_KEY }}` plus an `if [ -z "$LINEAR_API_KEY" ]` guard), never in a job-level `if:`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `pnpm sync:github` and a scheduled Action MUST refresh curated project metadata + READMEs and open a PR (never push to main).
- **FR-002**: Experience and articles arrive by PRs from Jobber / pos-t-er, validated by the same schemas in CI.
- **FR-003**: Site-first flow: when a new article is merged to main, a workflow opens a GitHub issue labelled `linkedin-teaser` with the canonical URL; pos-t-er drafts a teaser for Benjamin's review and saves it as a LinkedIn draft. Nothing is published automatically.
- **FR-004**: Linear sync: PR bodies with `SIDE-xx` move issues (opened -> In Review, approved -> Approved, merged -> Done) using a `LINEAR_API_KEY` repo secret, checked at step level through `env:` (see US-024).
- **FR-005**: All sync jobs MUST be idempotent and have a dry-run mode.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Two consecutive sync runs with no upstream change produce no PR.

## Assumptions

- pos-t-er can read GitHub issues on this repo or is notified by the parent bot.
- SIDE-54 (D-051): the first slice is the local command `pnpm teaser:draft` that prints a teaser draft from an article. The workflow that opens the `linkedin-teaser` issue and the pos-t-er handoff (through Fatha) are not built yet (Q-C1).

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
