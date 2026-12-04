# pixel-perfect-gate reference provenance

References live under `pixel-gate/references/<route.id>/<viewport.name>.png` (desktop `1440x900`, mobile `390x844`). All three home captures load `/?pg=1` (motion off, no Story Mode).

## Environment

| Field | Value |
|---|---|
| Source commit | `61142ea` (branch `feat/SIDE-40-blocking-gate`, after merging the PR #6 review fixes `a82dad0`) |
| OS | Linux: Debian GNU/Linux 13 (trixie), kernel 6.12 x86_64 (the agent box, not the CI runner) |
| Chromium | `159.0.8154.6` (Playwright's bundled build) |
| Playwright | `1.65.1` |
| Gate commit | `8ccb3e13ba038e085b826081332a78c4177ed739` (`neobenjax/eval-tools-for-agents`), the same pin as `PIXEL_GATE_SHA` in `ci.yml` |
| Build prep | `rm -rf .next/cache/images && pnpm build && pnpm start --port 3311` |
| Captured | 2026-12-04, about 4:15 PM America/Toronto |

The gate never saves a screenshot as a reference, so each one is captured by running the gate against a 1x1 placeholder reference and keeping the `actual.png` it writes. The size mismatch stops the diff before anything overwrites that file:

| Route ID | Size (desktop / mobile) | Capture command |
|---|---|---|
| `home` | 1440x3741 / 390x5881 | `pixel-gate --url http://127.0.0.1:3311/?pg=1 --viewport <W>x<H> --full-page --ref dummy-1x1.png --dpr 1 --config pixel-gate/pixel-gate.config.json --out .visual-eval/capture-home-<vp>` |
| `home-fold` | 1440x900 / 390x844 | same command without `--full-page` |
| `home-footer` | 1440x87 / 390x146 | same command with `--full-page --selector footer` |

The PNG is then copied from `.visual-eval/capture-<route>-<vp>/actual.png` to `pixel-gate/references/<route>/<vp>.png`.

## CI check

CI on the same pinned gate measured 0.026% (desktop) and 0.062% (mobile) against the earlier full-page references, even though its saved `actual.png` decoded pixel-identical to the reference (see the gate issue draft about non-zero mismatch on identical images). `maxDiff: 0.08` sits just above that floor. If CI reports more than that for these references, re-capture from the CI `pixel-gate-reports` artifact (`.visual-eval/ci/<route>-<vp>/actual.png`) and update this table.

## Regression proof

These are local runs on the build above with `PIXEL_GATE_BLOCKING=1` and `node scripts/pixel-gate/run.mjs`, each against a rebuilt site:

| Change | home (full page) | home-fold | home-footer | Exit |
|---|---|---|---|---|
| none (baseline) | 0% / 0% pass | 0% / 0% pass | 0% / 0% pass | 0 |
| footer quote reverted to "Built step-by-step, in public." | 0.012% / 0.028% pass | 0% / 0% pass | **0.515% / 1.142% FAIL** | **1** |
| headline accent lost (`.v2-h1-b` uses `--ink`) | **0.164% / 0.106% FAIL** | **0.683% / 0.737% FAIL** | 0% / 0% pass | **1** |

The full-page capture alone misses the footer change. The fold and footer crops make each of these regressions a large share of its image.
