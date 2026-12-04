# pixel-perfect-gate reference provenance

References live under `pixel-gate/references/<route.id>/<viewport.name>.png` (desktop `1440x900`, mobile `390x844`).
Before building for a reference capture, clear `.next/cache/images` and run `pnpm build && pnpm start --port 3311`.

## Environment

| Field | Value |
|---|---|
| OS | Linux (`ubuntu-latest`, exact runner `TBD by capture`) |
| Chromium | `159.0.8154.6` |
| Playwright | `1.65.1` |
| Gate commit | `8ccb3e13ba038e085b826081332a78c4177ed739` (`neobenjax/eval-tools-for-agents`, v0.1.0) |
| Build prep | `rm -rf .next/cache/images && pnpm build && pnpm start --port 3311` |

## Captured references

| Route ID | Viewports | Source commit | OS | Capture command |
|---|---|---|---|---|
| `home` | `desktop` (1440x900), `mobile` (390x844) | `TBD by capture` | `TBD by capture` | `pixel-gate --url http://127.0.0.1:3311/?pg=1 --viewport <W>x<H> --full-page --dpr 1 --config pixel-gate/pixel-gate.config.json --out <out>` (`TBD by capture`) |
| `home-fold` | `desktop` (1440x900), `mobile` (390x844) | `TBD by capture` | `TBD by capture` | `pixel-gate --url http://127.0.0.1:3311/?pg=1 --viewport <W>x<H> --dpr 1 --config pixel-gate/pixel-gate.config.json --out <out>` (`TBD by capture`) |
| `home-footer` | `desktop` (1440x900), `mobile` (390x844) | `TBD by capture` | `TBD by capture` | `pixel-gate --url http://127.0.0.1:3311/?pg=1 --viewport <W>x<H> --full-page --selector footer --dpr 1 --config pixel-gate/pixel-gate.config.json --out <out>` (`TBD by capture`) |

## Regression proof

`TBD by capture` (supervisor to record seeded headline-accent and footer-quote regression mismatch percentages against `home`, `home-fold`, and `home-footer`, confirming `maxDiff: 0.08` catches both).
