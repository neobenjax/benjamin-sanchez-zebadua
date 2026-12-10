# CI/CD

Workflow: [.github/workflows/ci.yml](../../.github/workflows/ci.yml). Triggers: PRs into `version2`, pushes to `version2`, manual.

| Job | Blocking | What |
|---|---|---|
| quality | yes (15m timeout) | `pnpm lint` (0 errors), `pnpm lint:css`, `pnpm lint:docs`, `pnpm typecheck`, `pnpm test` |
| build | yes (15m timeout) | `pnpm build` (theme transpile, tags, `next build`); uploads `.next` for the next jobs |
| e2e | yes (20m timeout) | Playwright on `next start` at 1440x900 and 390x844 + axe ratchet |
| pixel-gate | 3 home captures blocking (`home`, `home-fold`, `home-footer`, `maxDiff: 0.08`); other routes report-only (D-036; 90s per call, 25m run step / 30m job timeout) | pinned eval-tools `b9370f8` (D-042), Chromium 1.65.1, every route x viewport (`/?pg=1` for home): Gate 1 + Gate 3 static, Gate 2 when a reference exists; the job summary is a single table from `scripts/pixel-gate/run.mjs` (one row per route x viewport, with Diff/Limit/result) and each CLI call passes `--no-step-summary` (D-044); the `pixel-gate-reports` artifact uploads `.visual-eval/` (diff images and reports) |
| lighthouse | report job, not in required checks (20m timeout; fails if error-tier budgets break) | `pnpm perf:js` (first-load JS budget) and `pnpm perf:lighthouse` (`@lhci/cli@0.16.1`, 5 mobile runs on `/`) with two-tier budgets (D-063); uploads `.lighthouseci` as `lighthouse-reports` |

Planned: Lighthouse CI (M5, blocking), content schema/copy lint (M1), profile README (M4).

## GitHub projects sync

Workflow: [.github/workflows/sync-github-projects.yml](../../.github/workflows/sync-github-projects.yml). Runs `pnpm sync:github` (`scripts/projects/sync-readmes.mjs`) every two weeks (the workflow triggers on a weekly Monday 09:17 UTC cron and `scripts/projects/biweekly-gate.mjs` skips odd epoch weeks so runs alternate cleanly across year boundaries). Manual `workflow_dispatch` runs (with a `dry_run` boolean input, default `false`) always bypass the parity guard.

The sync is idempotent: if a project's fetched `README.md` is byte-identical to the committed snapshot and `repo`, `branch`, `sha`, and `committedAt` in `meta.json` are unchanged, it writes nothing so `fetchedAt` does not churn. When the head commit changes, `sha`, `committedAt`, and `fetchedAt` update in `meta.json` (and `committedAt` is shown as "Updated <date>" on project cards and project pages when present). When nothing changes across `content/projects/`, the workflow prints `No changes; no PR opened.` and opens no PR. `mindbubble` stays on hold and excluded until its repository is public.

When at least one project changes, the workflow commits only `content/projects/` to the bot-owned branch `bot/sync-github-projects` and opens (or updates) a PR into `version2` titled `Refresh GitHub project snapshots`. The PR body comes from `--summary "$RUNNER_TEMP/sync-summary.md"`, which lists only updated slugs, `owner/repo`, and 7-character SHAs (never README text). For any updated slug that has an `override.md`, the summary adds a note that the site-side override wins over `README.md` and should be re-checked against the new README.

### Run it yourself

- Preview locally without writing files: `pnpm sync:github -- --dry-run` (or `SYNC_DRY_RUN=1`).
- Write `content/projects` locally: `GITHUB_TOKEN=<a token that can read the public repos> pnpm sync:github` (a token is optional for public repos, but avoids the rate limit), then commit `content/projects` on a branch and open a PR.
- In GitHub, open the Actions tab and use the "Run workflow" button on `GitHub projects sync`.

Known limits:

- GitHub only runs scheduled workflows from the repository's default branch (`main`), and `workflow_dispatch` also needs the workflow file on `main` before it appears in the Actions UI or API. Both the schedule and `workflow_dispatch` stay dormant until this workflow file is on `main`.
- The repository setting "Allow GitHub Actions to create and approve pull requests" must be turned on.
- PRs opened with the built-in `GITHUB_TOKEN` do not start CI by themselves (Benjamin chose no `SYNC_PR_TOKEN`, D-085), so close and reopen the sync PR to start CI.
- Squash-merging in the GitHub UI gives a verified commit; the bot commit itself is unsigned.

### Post-launch plan (not built yet)

After launch, `version2` is merged into `main` and deleted, and a new `staging` branch becomes the integration branch. PRs from `staging` to `main` will require CI checks on, and the sync workflow checkout `ref` and PR `--base` will change from `version2` to `staging`. Nothing is changed now.

## Content intake

Workflow: [.github/workflows/content-intake.yml](../../.github/workflows/content-intake.yml). Triggers on `pull_request` (`opened`, `synchronize`, `reopened`, `edited`) for `version2`. Going to be a required check on `version2` (`Content intake (schema + wording)`) once Benjamin applies the ruleset change; 10m timeout.

Runs `pnpm content:check` (`scripts/content/pr-guard.mjs`) to validate `content/experience/*` and `content/post/*` branch allowlists, symlinks/submodules, PR template sections (including the `Draft or live` field for post PRs), experience schema/rules, and article front matter/body rules (body wording is checked for changed articles on every PR into `version2`). It lives in its own workflow so editing a PR description re-runs the template check without restarting `build`, `e2e`, or `pixel-gate`.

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

On `version2`: require PRs, require status checks `Lint, typecheck, unit tests`, `Build (next build)`, `E2E + a11y (Playwright on next start)`, `pixel-perfect-gate (Linux, pinned; home blocking)`, and `Content intake (schema + wording)` (Benjamin applies this ruleset change himself), require 1 approval, no force pushes. `main`: same plus restrict who can push. Fatha cannot set this; Benjamin can in GitHub Settings > Branches (or ask Fatha to draft the ruleset JSON).

## Deploys

Vercel deploys `main` to production and builds a preview for `version2` only. PR and feature-branch builds are skipped by the `ignoreCommand` in `vercel.json` (D-040, deployment rate limit), so PRs have no preview URL; CI's blocking `pixel-gate` is the per-PR visual check. A deploy with no git ref (Vercel CLI) still builds. Blocking checks never depend on a Vercel deployment.

## Fonts

Fonts are committed in `src/fonts/` and loaded with `next/font/local` (D-043), so `next build` makes no font network request. A unit test blocks `next/font/google`. Provenance and licences: `src/fonts/README.md`.
