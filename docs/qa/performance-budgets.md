# Performance and accessibility budgets

Configuration: [lighthouserc.json](../../lighthouserc.json), [scripts/perf/js-budget.mjs](../../scripts/perf/js-budget.mjs), [scripts/perf/lighthouse.mjs](../../scripts/perf/lighthouse.mjs).
Constitution target: [Principle VII](../../.specify/memory/constitution.md#vii-accessibility-and-performance-budgets).
Decision record: [D-063](../decision-log.md).

## Two-tier enforcement

The `lighthouse` CI job runs on every PR into `version2` and fails when an **Error** tier budget breaks. The **Warn** tier holds the constitution targets and prints warnings without failing the job, so we can track the gap and ratchet down once open visual decisions are resolved.

| Metric | Error tier (fails CI) | Warn tier (constitution target) | Notes |
|---|---|---|---|
| Performance (mobile) | >= 85 | >= 90 | Median of 5 runs |
| Accessibility | >= 95 | >= 95 | Median of 5 runs |
| Best Practices | >= 95 | >= 95 | Median of 5 runs |
| SEO | >= 95 | >= 95 | Median of 5 runs |
| LCP | <= 4,200 ms | <= 2,500 ms | Simulated slow 4G (mobile preset) |
| CLS | <= 0.08 | <= 0.05 | Median of 5 runs |
| TBT | <= 300 ms | <= 200 ms | Lab proxy for INP (<= 200 ms) |
| Total byte weight | <= 2,300,000 B | - | Median of 5 runs |
| First-load JS (`/`) | <= 200 KiB (204,800 B) | <= 170 KiB (174,080 B) | Gzip level 9, KiB = 1,024 B |

## Measured baselines (2026-12-09)

Measured on this repo after `pnpm build` then `next start`, using Lighthouse 13 mobile preset (simulated slow 4G), 5 runs, with Chromium from Playwright:

- **Performance**: 86, 89, 94, 90, 90 (median 90).
- **Accessibility / Best Practices / SEO**: 100 / 100 / 100 in every run.
- **LCP (simulated)**: 3,787, 3,625, 2,939, 3,610, 3,604 ms (median ~3,600 ms). Unthrottled LCP is ~120 ms; the gap comes from the simulated network throttle combined with the Story Mode boot reveal (D-030).
- **CLS**: 0.0597 to 0.0622 (from the boot log `div.v2-boot > ol.v2-boot-log`).
- **TBT**: 46 to 154 ms (lab proxy for INP, which lab runs cannot measure directly).
- **Total byte weight**: ~1.99 MB (1.48 MB of it is `public/favicon.svg`, a PNG wrapped in an SVG).
- **First-load JS (`/`)**: 182,018 bytes (177.75 KiB) across 11 `<script src>` files in `.next/server/app/index.html` (gzip level 9, excluding `noModule` legacy polyfills).

## Running locally

```bash
pnpm build
pnpm perf:js
pnpm perf:lighthouse
```

`pnpm perf:lighthouse` starts `next start` on port `3431`, runs `npx --yes @lhci/cli@0.16.1 autorun --config=lighthouserc.json`, writes reports to `.lighthouseci/`, and stops its server process on exit. Set `CHROME_PATH` to override the Playwright Chromium binary.

## How to ratchet

When a fix brings a metric within the constitution target with comfortable headroom, move that threshold from the warn tier into the error tier in [lighthouserc.json](../../lighthouserc.json) or lower `ERROR_CAP_KIB` in [scripts/perf/js-budget.mjs](../../scripts/perf/js-budget.mjs), update this table, and record the change in [the decision log](../decision-log.md).

## Open decisions for Benjamin

Recorded answers from Benjamin (2026-12-10 08:00 ET, [open-questions.md](../content/open-questions.md) `Q-R1` to `Q-R4`, [D-065 and D-066](../decision-log.md)):

1. **Hero LCP (~3.6 s simulated vs 2.5 s target)**: Tied to Story Mode boot (D-030). **RESOLVED 2026-12-10 (`Q-R1`, D-065)**: the intro animation keeps its current length. Load above-the-fold assets and scripts first and defer everything else so it loads behind the animation. On a reload without the animation, the deferred scripts come from cache.
2. **CLS (0.06 vs 0.05 target)**: Caused by the boot log lines appearing during the same Story Mode boot sequence. **RESOLVED 2026-12-10 (`Q-R2`, D-065)**: the fixed-height intro log is approved.
3. **Favicon weight (`public/favicon.svg`)**: Weighs 1.9 MB on disk (~1.48 MB transferred in Lighthouse) because it wraps a PNG inside an SVG. **RESOLVED 2026-12-10 (`Q-R3`, D-066)**: generate a new icon set from the new header logo to replace the 1.9 MB file.
4. **First-load JS (177.75 KiB gz vs 170 KiB target, ~8 KiB over)**: **RESOLVED 2026-12-10 (`Q-R4`, D-065)**: the JS over the 170 KiB budget gets handled by the same lazy-load and defer work.

Note: removing `/old` and v1 components, image-format work, and speculation rules from the SIDE-63 description are not included in this PR because `src/app/not-found.tsx`, `src/app/error.tsx`, `src/app/insights/`, and `src/app/entry/[slug]/` still use the v1 Footer, so removing them would change visible pages.

## D-080 follow-up (2026-12-10)

- **First-load JS (`/`) before**: 183,478 B (179.18 KiB across 12 files).
- **First-load JS (`/`) after**: 173,294 B (169.23 KiB across 11 files), under the 170 KiB (174,080 B) target.

Measured Lighthouse medians (5 runs each, mobile preset, same machine, `pnpm build` then `pnpm perf:lighthouse`):

| Metric | Before (version2) | After (D-080) |
|---|---|---|
| Performance | 89 | 90 |
| Accessibility / Best Practices / SEO | 100 / 100 / 100 | 100 / 100 / 100 |
| LCP | 3,634 ms | 3,697 ms |
| CLS | 0.0622 | 0.0000 |
| TBT | 74 ms | 58 ms |
| Total byte weight | 1,988,247 B | 1,978,976 B |

LCP stays near 3.6 s because the hero headline is revealed by the 2.5 s Story Mode intro, which keeps its length by decision (Q-R1); the deferred code now loads behind it. Total byte weight still includes the 1.9 MB favicon, which the D-081 icon set PR replaces.

## D-081 icon set (2026-12-10)

Replaced the legacy icon files with the v2 B-mark vector (`public/brand/logo-mark.svg`, 340 B) and `pnpm icons:generate` outputs:

| File | Old size (bytes) | New size (bytes) | Notes |
|---|---|---|---|
| `public/brand/logo-mark.svg` | - | 340 | Source SVG |
| `public/favicon.svg` | 1,964,034 | 340 | Replaced PNG-wrapped SVG |
| `public/favicon.ico` | 15,086 | 1,457 | 16, 32, and 48 px PNG entries |
| `public/favicon-96x96.png` | 16,435 | 1,208 | Direct SVG render |
| `public/apple-touch-icon.png` | 50,607 | 2,151 | 180x180 opaque with padding |
| `public/web-app-manifest-192x192.png` | 57,593 | 1,765 | 192x192 opaque with safe-zone padding |
| `public/web-app-manifest-512x512.png` | 212,824 | 5,857 | 512x512 opaque with safe-zone padding |
| `public/favicon.png` | 3,511 | deleted | Unreferenced |
| `src/app/favicon.ico` | 15,086 | deleted | Duplicate of `public/favicon.ico` |
