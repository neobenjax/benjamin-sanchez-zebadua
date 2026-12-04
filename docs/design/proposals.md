# Design direction: "Signal Workbench"

Status: direction agreed in principle (D-003). Visual references are produced in M1 and become pixel-gate references.

## Where it came from

- **Proposal A, Story Mode** (memorability): console boot sequence turns into the hero, Feeling Lucky "re-rolls the world", projects as illustrated quests, Experience as a level map with an FPV-style fly-through, About as "photo mode".
- **Proposal B, Signal** (clarity in 7 seconds): editorial, monumental type, console as a live build log, projects as problem, why I built it, result; experience as a results timeline; motion limited to transitions.
- **Benjamin (2026-12-04):** apply B's clarity to the front page and Experience, but the site is not a "hire me" pitch. It should show real effort and knowing what he is doing.

## Refined direction

B is the skeleton, A is the seasoning.

- **The page reads like a well-made technical broadsheet.** Full-width monumental headline from frame one, one quiet contact row, then the work. No boot screen in front of the content, no 50/50 split, no card grid.
- **Every "wow" is real.** The console types real commands and real recent activity (commits on curated repos, latest article titles). No fake LIVE dots or percentages.
- **The design system is the Easter egg.** Feeling Lucky re-rolls palette AND type with a View Transition wipe from the dice; the personalizer shows the same tokens working live. A visitor discovers the site is built on a real system.
- **Projects as an editorial index** (1px rules, not cards): name, the reason it exists in his words, status. Hover/focus moves a small indicator; a row leads to the README page.
- **Experience as a results rail**: scan title, company, dates and one result per role; details on demand; a CSS scroll-driven rail marks progress (static under reduced motion).
- **About as a contact sheet** of the outdoors and FPV life, with Antigravity-generated gear/abstract illustrations in one art direction.
- **Default theme**: a light, architectural base with one deliberate accent (not dark-slate-plus-neon, not beige). Dark presets live in the personalizer and Feeling Lucky.

## Six signature moments (with reduced-motion fallbacks)

| Moment | Where | Reduced motion |
|---|---|---|
| Build-log console | Front page under the hero | Final transcript shown statically |
| Feeling Lucky wipe | Dice control | Instant token swap |
| Token workbench | /theme-personalize | Controls snap, no easing |
| Editorial project index | Front page, /projects | Focus/hover colour only |
| Scroll-linked experience rail | /experience | Static full rail |
| Contact sheet + lightbox | /about | Instant open, no autoplay |

## Risks we watch (from the critique)

1. Font swaps breaking layout or contrast at 390px: vetted pairings with metric-matched fallbacks, AA clamp, Gate 1 on every route at both viewports.
2. Hero length vs display size: the main line is 22 words, so the display size is tuned to keep contact and the first project row near the fold on a laptop.
3. GitHub limits and raw README markup: build-time fetch, committed snapshots, a strict prose stylesheet.
4. Theme flash: a tiny inline script applies saved tokens before paint.
5. Story Mode creep: every moment must pass the 7-second test or it moves off the front page.

Full critique: [critique-agy-2026-12-04.md](critique-agy-2026-12-04.md).
