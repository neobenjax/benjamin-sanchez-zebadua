# CI/CD

Workflow: [.github/workflows/ci.yml](../../.github/workflows/ci.yml). Triggers: PRs into `version2`, pushes to `version2`, manual.

| Job | Blocking | What |
|---|---|---|
| quality | yes (15m timeout) | `pnpm lint` (0 errors), `pnpm lint:css`, `pnpm lint:docs`, `pnpm typecheck`, `pnpm test` |
| build | yes (15m timeout) | `pnpm build` (theme transpile, tags, `next build`); uploads `.next` for the next jobs |
| e2e | yes (20m timeout) | Playwright on `next start` at 1440x900 and 390x844 + axe ratchet |
| pixel-gate | 3 home captures blocking (`home`, `home-fold`, `home-footer`, `maxDiff: 0.08`); other routes report-only (D-036; 90s per call, 25m run step / 30m job timeout) | pinned eval-tools `b9370f8` (D-042), Chromium 1.65.1, every route x viewport (`/?pg=1` for home): Gate 1 + Gate 3 static, Gate 2 when a reference exists; the job summary is a single table from `scripts/pixel-gate/run.mjs` (one row per route x viewport, with Diff/Limit/result) and each CLI call passes `--no-step-summary` (D-044); the `pixel-gate-reports` artifact uploads `.visual-eval/` (diff images and reports) |

Planned: Lighthouse CI (M5, blocking), content schema/copy lint (M1), GitHub projects sync (M4, scheduled), profile README (M4).

## Content intake

Workflow: [.github/workflows/content-intake.yml](../../.github/workflows/content-intake.yml). Triggers on `pull_request` (`opened`, `synchronize`, `reopened`, `edited`) for `version2`. Not yet a required check; 10m timeout.

Runs `pnpm content:check` (`scripts/content/pr-guard.mjs`) to validate `content/experience/*` and `content/post/*` branch allowlists, symlinks/submodules, PR template sections, experience schema/rules, and article front matter/body rules (body wording is checked for changed articles on every PR into `version2`). It lives in its own workflow so editing a PR description re-runs the template check without restarting `build`, `e2e`, or `pixel-gate`.

## Linear stage sync

Workflow: [.github/workflows/linear-sync.yml](../../.github/workflows/linear-sync.yml). Triggers on `pull_request` (`opened`, `reopened`, `ready_for_review`, `closed`) and `pull_request_review` (`submitted`) for `version2` and `main`.

The workflow checks out the PR base commit (`github.event.pull_request.base.sha`, `persist-credentials: false`) so it always runs the base branch's script, skipping cleanly if the script does not yet exist at the base commit.

Trusted issue keys (`SIDE-<n>`, case-insensitive, deduplicated):

- Bare keys in the PR title and head branch name.
- Keys in the PR body only when directly preceded by a linking word (`close`/`closes`/`closed`, `fix`/`fixes`/`fixed`, `resolve`/`resolves`/`resolved`, optional colon).

Transitions:

- PR opened or reopened (non-draft) or marked `ready_for_review` -> `In Review`
- Review submitted with state `approved` -> `In Review` (never moves a `Done`/`Canceled` issue backwards)
- PR closed and merged -> `Done` (only a merged close sets `Done`; also attaches the merged PR link via `PR_URL`, idempotently per issue and URL)

If `LINEAR_API_KEY` is not set (for example on fork PRs), the script exits 0 and skips syncing. To preview planned transitions locally without an API key, run:

```bash
PR_EVENT=pull_request PR_ACTION=opened PR_TITLE="feat: SIDE-60" node scripts/linear-sync-pr.mjs --dry-run
```

(Setting `LINEAR_DRY_RUN=1` enables the same dry-run mode.)

## Branch protection (recommended, needs repo admin)

On `version2`: require PRs, require status checks `Lint, typecheck, unit tests`, `Build (next build)`, `E2E + a11y (Playwright on next start)`, and `pixel-perfect-gate (Linux, pinned; home blocking)`, require 1 approval, no force pushes. `main`: same plus restrict who can push. Fatha cannot set this; Benjamin can in GitHub Settings > Branches (or ask Fatha to draft the ruleset JSON).

## Deploys

Vercel deploys `main` to production and builds a preview for `version2` only. PR and feature-branch builds are skipped by the `ignoreCommand` in `vercel.json` (D-040, deployment rate limit), so PRs have no preview URL; CI's blocking `pixel-gate` is the per-PR visual check. A deploy with no git ref (Vercel CLI) still builds. Blocking checks never depend on a Vercel deployment.

## Fonts

Fonts are committed in `src/fonts/` and loaded with `next/font/local` (D-043), so `next build` makes no font network request. A unit test blocks `next/font/google`. Provenance and licences: `src/fonts/README.md`.
