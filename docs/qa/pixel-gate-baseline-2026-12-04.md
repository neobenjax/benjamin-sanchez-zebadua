# pixel-perfect-gate baseline on v1 (2026-12-04)

Run locally on the box with eval-tools-for-agents at `8ccb3e1` (v0.1.0), `pnpm build && pnpm start`, `pixel-gate --url ... --gate3-static`, no references.

| Route | Viewport | Gate 1 fails | Gate 3 fails | Main causes |
|---|---|---|---|---|
| / | 1440x900 | 9 | 0 | shields.io badge `<img>`s aborted by the fail-closed network allowlist (broken image); `/_vercel/insights/script.js` 404 outside Vercel (console + network error); SVG icon path overlaps |
| / | 390x844 | 23 | 0 | the above plus mobile overflow (a section 445px wide in a 390px screen) |
| /theme-personalize | 1440x900 | 31 | 1 | clipped headings (`h1` "Design System Engine", `h2`), clipped-text warnings, many SVG icon path overlaps |
| /theme-personalize | 390x844 | 100 | 1 | table and button overflow past 390px, clipped-text warnings, plus the above |

Additional v1 note (2026-12-04): `/insights` also reported clipped-text warnings in Gate 1 alongside `/theme-personalize`.

Takeaways for v2 (inputs to M1 stories):

- No third-party runtime images (badges) and no external fonts: self-host.
- Load `@vercel/analytics` only on Vercel (or mask/allow in CI) so Gate 1 has no 404 noise.
- Icons: mark decorative SVGs `data-allow-overlap` or use single-path icons; feedback to Cody if overlaps inside one `<svg>` should be ignored by the gate (possible pixel-gate improvement).
- Mobile tables need a container-query layout.
