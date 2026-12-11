# pixel-perfect-gate reference provenance

References live under `pixel-gate/references/<route.id>/<viewport.name>.png` (desktop `1440x900`, mobile `390x844`). All three home captures load `/?pg=1` (motion off, no Story Mode).

## Source of the references

**References must come from CI runs from now on.** A reference captured on another machine (the agent box included) fails on CI, because Chromium draws text slightly differently between machines. Cropped captures suffer most: on the first CI run, the box references gave 0.105% (desktop) and 0.412% (mobile) on `home-fold`, with about 3,700 pixels differing, all in the nav bar text.

At that time, three of the six references were left unchanged: `home-fold` desktop, `home-fold` mobile, and `home-footer` desktop. They were still the `actual.png` files from the `pixel-gate-reports` artifact of CI run `47437034445` (job `pixel-perfect-gate (Linux, pinned; home blocking)`, commit `a44b753`, branch `feat/SIDE-40-blocking-gate`, which includes PR #6 at `52cce18`: the nav links to real routes and the mobile tab-order fix). That set replaced earlier captures from runs `47434160666` (commit `180da23`) and `47426955647` (commit `7fc25b8`).

The other three references (`home` desktop, `home` mobile, and `home-footer` mobile) were replaced with the `actual.png` files from CI run `47595057550` (same job name, commit `c15f644`, branch `neobenjax/side-50-approved-why-lines`). Benjamin approved the four project why lines and they now show on the front page, which shortened the home page, so those three captures changed. On that run, the three references left in place were byte-identical to CI (0%). This update did not change thresholds, routes, config, or the gate pin. The job ran on `ubuntu-latest` with the pinned gate and a fresh `next build`.

On 2026-12-08, for SIDE 66 (the nav disclosure menu, D-052), Benjamin approved replacing two mobile references, `home` mobile and `home-fold` mobile, with the `actual.png` files from the `pixel-gate-reports` artifact of CI run `48178991478` (commit `901ae8f`, branch `neobenjax/side-66-disclosure-menu-for-the-nav-at-narrow`). The icon-only menu button puts the mobile links behind the button and "Feeling lucky" on its own row, so the closed mobile header is 21px shorter and the full mobile home capture is now 390x5935. Benjamin accepted the 1px border rounding difference in the hero figure caption and one project divider. The other four references (`home` desktop, `home-fold` desktop, and `home-footer` desktop and mobile) are unchanged. Thresholds, routes, config, and the gate pin did not change.

On 2026-12-08, for SIDE 57 (the hero CV slot shows nothing while `cv.status` is `todo`, D-058), Benjamin approved refreshing the four home captures that change because the "CV available soon" text is gone: `home` desktop, `home` mobile, `home-fold` desktop and `home-fold` mobile. They are the `actual.png` files from the `pixel-gate-reports` artifact of CI run `48191773691` (commit `dd3bfff`, branch `neobenjax/side-57-cv-button-as-a-pluggable-asset`), byte-identical to that artifact. Measured against the old references: `home` 0.009% / 0.012%, `home-fold` 0.021% / 0.084% (desktop / mobile; only `home-fold` mobile was over the 0.08% limit). The two `home-footer` references are unchanged (0% on both).

On 2026-12-10, for SIDE 62 (metadata follow-up, D-082: the footer "Personalize" link to /theme-personalize was removed, Q-G4), Benjamin approved at 8:51 AM ET refreshing three references, `home` mobile, `home-footer` desktop and `home-footer` mobile, with the `actual.png` files from the `pixel-gate-reports` artifact of CI run `48559212356` (job `pixel-perfect-gate (Linux, pinned; home blocking)`, commit `a44ab60`, branch `neobenjax/side-62-metadata-followup`, PR #37). The footer lost its "Personalize" link, so the mobile footer is now 146px tall (was 192px) and the mobile full-page home capture is now 390x5889 (was 390x5935). The other references (`home` desktop and `home-fold` desktop and mobile) are unchanged. Thresholds, routes, config, and the gate pin did not change.

On 2026-12-10, for SIDE 58 (first sync test run, PR #46, populating `committedAt` in `content/projects/*/meta.json` so home project cards show the "Updated <date>" line added in D-085), Benjamin approved refreshing three references, `home` desktop, `home` mobile, and `home-footer` mobile, with the `actual.png` files from the `pixel-gate-reports` artifact of CI run `48671291563` (job `pixel-perfect-gate (Linux, pinned; home blocking)`, commit `bce44a6`, branch `neobenjax/side-58-first-projects-sync`, PR #46). Showing the updated dates on project cards increased the full-page home height to 1440x3784 (was 1440x3717) on desktop and 390x6018 (was 390x5889) on mobile. The other three references (`home-fold` desktop and mobile, `home-footer` desktop) are unchanged (0%). Thresholds, routes, config, and the gate pin did not change.

On 2026-12-10, for SIDE 62 (showing the Download CV button in the hero, D-092, PR #49), Benjamin approved refreshing the four home captures that change because the "Download CV" button is now shown: `home` desktop, `home` mobile, `home-fold` desktop, and `home-fold` mobile, with the `actual.png` files from the `pixel-gate-reports` artifact of CI run `48723555330` (job `pixel-perfect-gate (Linux, pinned; home blocking)`, commit `f80ef4e`, branch `neobenjax/side-62-show-cv-button`, PR #49). Measured against the previous references: `home` 0.005% / 0.011%, `home-fold` 0.021% / 0.082% (desktop / mobile; `home-fold` mobile was over the 0.08% limit). The two `home-footer` references are unchanged (0% on both). Thresholds, routes, config, and the gate pin did not change.

| Field | Value |
|---|---|
| Captured on | GitHub Actions `ubuntu-latest`. `home-fold` desktop and `home-footer` desktop: 2026-12-04. `home` desktop and `home-footer` mobile: 2026-12-05, CI run `47595057550`. `home` mobile and `home-fold` mobile: 2026-12-08, CI run `48178991478`. SIDE 57 (2026-12-08, CI run `48191773691`) then replaced `home` and `home-fold`, desktop and mobile. SIDE 62 (2026-12-10, CI run `48559212356`) then replaced `home` mobile and `home-footer` desktop and mobile. SIDE 58 (2026-12-10, CI run `48671291563`) then replaced `home` desktop, `home` mobile, and `home-footer` mobile. SIDE 62 D-092 (2026-12-10, CI run `48723555330`) then replaced `home` and `home-fold`, desktop and mobile. |
| Source commit | `home-fold` desktop and `home-footer` desktop: `a44b753`. `home` desktop and `home-footer` mobile: `c15f644`. `home` mobile and `home-fold` mobile: `901ae8f`. SIDE 57 then replaced `home` and `home-fold`, desktop and mobile: `dd3bfff`. SIDE 62 then replaced `home` mobile and `home-footer` desktop and mobile: `a44ab60`. SIDE 58 then replaced `home` desktop, `home` mobile, and `home-footer` mobile: `bce44a6`. SIDE 62 D-092 then replaced `home` and `home-fold`, desktop and mobile: `f80ef4e`. |
| Re-verified | CI run `47442741626` (commit `20eaa09`, gate `2ce8c75`, D-041). CI run `47457281636` (commit `b6869b3`, gate `b9370f8`, D-042): every `actual.png` is byte-identical to the committed reference (same sha256), so the gate bump did not change them. CI run `47464389000` (commit `827aab5`, SIDE 69, D-043): self-hosted fonts via `next/font/local`; again every `actual.png` is byte-identical to the committed reference (same sha256), so no reference was recaptured. CI run `47595057550` (commit `c15f644`, SIDE 50): `home-fold` desktop, `home-fold` mobile, and `home-footer` desktop were byte-identical (0%); `home` desktop, `home` mobile, and `home-footer` mobile were recaptured from that run's `actual.png` files. |
| Chromium | `159.0.8154.6` (Playwright's bundled build) |
| Playwright | `1.65.1` |
| Gate commit | `b9370f837447aa3f4046b08add576a36ce40c6e8` (`neobenjax/eval-tools-for-agents`), the same pin as `PIXEL_GATE_SHA` in `ci.yml` |
| Build prep | `rm -rf .next/cache/images && pnpm build && pnpm start --port 3311` |

| Route ID | Size (desktop / mobile) | Captured by |
|---|---|---|
| `home` | 1440x3784 / 390x6018 | `pixel-gate --url http://127.0.0.1:3311/?pg=1 --viewport <W>x<H> --full-page --dpr 1 ...` (run by `scripts/pixel-gate/run.mjs`) |
| `home-fold` | 1440x900 / 390x844 | same, without `--full-page` |
| `home-footer` | 1440x87 / 390x146 | same, with `--full-page --selector footer` |

### How to refresh them

1. Open the CI run for the commit you want to freeze and download the `pixel-gate-reports` artifact.
2. Copy `.visual-eval/ci/<route>-<viewport>/actual.png` to `pixel-gate/references/<route>/<viewport>.png` for every blocking route.
3. Update the run id and commit in this file, and commit the PNGs in their own commit.
4. Re-run CI and check the gate is green.

Do this again after any change that alters home on purpose (copy, colours, layout). A blocking route with a missing reference is an infra error (exit 2), so every blocking route and viewport needs a committed PNG before the gate can pass.

### Why the gate build does not set VERCEL_ENV=production

The CI `build` job is shared with the `e2e` job. The four why lines that used to be drafts are now approved and shown in production (D-050), so the front-page why text the gate captures matches production. Revisit this if production-only markup is added.

## Regression proof

Measured on CI against the references above (run `47437034445`). After the bump to gate `2ce8c75` it was run again: a throwaway branch off `20eaa09` reverted the footer quote to "Built step-by-step, in public." and removed the headline accent (`.v2-h1-b` uses `--ink`), both in one commit. CI was dispatched on it (run `47443006852`, 2026-12-04; the same proof on the old pin was run `47437426889`), and the branch and run were deleted afterwards. Desktop / mobile:

| Capture | Mismatch | Result |
|---|---|---|
| `home` (full page) | 0.176% / 0.132% | FAIL |
| `home-fold` (headline accent) | 0.683% / 0.737% | FAIL |
| `home-footer` (footer quote) | 0.515% / 0.868% | FAIL |

The gate step exited 1, and Gate 1 and Gate 3 stayed clean. Every capture is well above `maxDiff: 0.08`. The baseline is the green run on `20eaa09` (run `47442741626`). The numbers are identical to the runs on the old gate pin, because the gate change touched only Gate 1, not the pixel diff. Each crop catches its own regression: the fold crop sees the headline and the footer crop sees the quote, while the full-page share of a footer-only change stays small (0.012% / 0.028% in the earlier local measurement).
