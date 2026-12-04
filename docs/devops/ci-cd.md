# CI/CD

Workflow: [.github/workflows/ci.yml](../../.github/workflows/ci.yml). Triggers: PRs into `version2`, pushes to `version2`, manual.

| Job | Blocking | What |
|---|---|---|
| quality | yes (15m timeout) | `pnpm lint` (0 errors), `pnpm lint:css`, `pnpm lint:docs`, `pnpm typecheck`, `pnpm test` |
| build | yes (15m timeout) | `pnpm build` (theme transpile, tags, `next build`); uploads `.next` for the next jobs |
| e2e | yes (20m timeout) | Playwright on `next start` at 1440x900 and 390x844 + axe ratchet |
| pixel-gate | 3 home captures blocking (`home`, `home-fold`, `home-footer`, `maxDiff: 0.08`); other routes report-only (D-036; 90s per call, 20m run step / 30m job timeout) | pinned eval-tools `8ccb3e1`, Chromium 1.65.1, every route x viewport (`/?pg=1` for home): Gate 1 + Gate 3 static, Gate 2 when a reference exists; summary in the job summary, reports as artifact |

Planned: Lighthouse CI (M5, blocking), content schema/copy lint (M1), Linear sync (M4, needs `LINEAR_API_KEY`), GitHub projects sync (M4, scheduled), profile README (M4).

## Branch protection (recommended, needs repo admin)

On `version2`: require PRs, require status checks `Lint, typecheck, unit tests`, `Build (next build)`, `E2E + a11y (Playwright on next start)`, and `pixel-perfect-gate (Linux, pinned; home blocking)`, require 1 approval, no force pushes. `main`: same plus restrict who can push. Fatha cannot set this; Benjamin can in GitHub Settings > Branches (or ask Fatha to draft the ruleset JSON).

## Deploys

Vercel deploys `main` to production. Previews for PRs and `version2` are assumed on (Benjamin, 2026-12-04); the first preview URL is checked on the foundations PR. Blocking checks never depend on the preview.
