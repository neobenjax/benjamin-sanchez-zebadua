# pixel-perfect-gate reference provenance

References live under `pixel-gate/references/<route.id>/<viewport.name>.png` (desktop `1440x900`, mobile `390x844`). All three home captures load `/?pg=1` (motion off, no Story Mode).

## Source of the references

**References must come from CI runs from now on.** A reference captured on another machine (the agent box included) fails on CI, because Chromium draws text slightly differently between machines. Cropped captures suffer most: on the first CI run, the box references gave 0.105% (desktop) and 0.412% (mobile) on `home-fold`, with about 3,700 pixels differing, all in the nav bar text.

All six current references are the `actual.png` files from the `pixel-gate-reports` artifact of CI run `47434160666` (job `pixel-perfect-gate (Linux, pinned; home blocking)`, commit `180da23`, branch `feat/SIDE-40-blocking-gate`, which includes PR #6 at `dbb7fed` with the nav change to real routes). They replace the earlier set from run `47426955647` (commit `7fc25b8`), because the nav change altered home. That job ran on `ubuntu-latest` with the pinned gate and a fresh `next build`.

| Field | Value |
|---|---|
| Captured on | GitHub Actions `ubuntu-latest`, 2026-12-04 |
| Source commit | `180da23` |
| Chromium | `159.0.8154.6` (Playwright's bundled build) |
| Playwright | `1.65.1` |
| Gate commit | `8ccb3e13ba038e085b826081332a78c4177ed739` (`neobenjax/eval-tools-for-agents`), the same pin as `PIXEL_GATE_SHA` in `ci.yml` |
| Build prep | `rm -rf .next/cache/images && pnpm build && pnpm start --port 3311` |

| Route ID | Size (desktop / mobile) | Captured by |
|---|---|---|
| `home` | 1440x3741 / 390x5960 | `pixel-gate --url http://127.0.0.1:3311/?pg=1 --viewport <W>x<H> --full-page --dpr 1 ...` (run by `scripts/pixel-gate/run.mjs`) |
| `home-fold` | 1440x900 / 390x844 | same, without `--full-page` |
| `home-footer` | 1440x87 / 390x192 | same, with `--full-page --selector footer` |

### How to refresh them

1. Open the CI run for the commit you want to freeze and download the `pixel-gate-reports` artifact.
2. Copy `.visual-eval/ci/<route>-<viewport>/actual.png` to `pixel-gate/references/<route>/<viewport>.png` for every blocking route.
3. Update the run id and commit in this file, and commit the PNGs in their own commit.
4. Re-run CI and check the gate is green.

Do this again after any change that alters home on purpose (copy, colours, layout). A blocking route with a missing reference is an infra error (exit 2), so every blocking route and viewport needs a committed PNG before the gate can pass.

### Why the gate build does not set VERCEL_ENV=production

The CI `build` job is shared with the `e2e` job, which asserts the draft "why" lines that production hides. The front page grid keeps project meta in the same column with or without those lines (PR #6, covered by its tests), so the layout the gate captures matches the production layout. Revisit this if production-only markup is added.

## Regression proof

These are local runs with `PIXEL_GATE_BLOCKING=1` and `node scripts/pixel-gate/run.mjs`, each against a rebuilt site. They were measured against references captured on the same machine, before the references moved to CI. The CI references differ from those by under 0.7% on the fold and 0% on the footer, so the failing numbers below still sit well above `maxDiff: 0.08` (the CI noise floor is 0.03% to 0.06% on the full page):

| Change | home (full page) | home-fold | home-footer | Exit |
|---|---|---|---|---|
| none (baseline) | 0% / 0% pass | 0% / 0% pass | 0% / 0% pass | 0 |
| footer quote reverted to "Built step-by-step, in public." | 0.012% / 0.028% pass | 0% / 0% pass | **0.515% / 1.142% FAIL** | **1** |
| headline accent lost (`.v2-h1-b` uses `--ink`) | **0.164% / 0.106% FAIL** | **0.683% / 0.737% FAIL** | 0% / 0% pass | **1** |

The full-page capture alone misses the footer change. The fold and footer crops make each of these regressions a large share of its image.
