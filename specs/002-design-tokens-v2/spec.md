# Feature Specification: Design tokens v2 and personalizer typography
**Feature Branch**: `feat/002-design-tokens-v2`
**Milestone**: M0/M1
**Created**: 2026-12-04
**Status**: Draft (foundations PR)
**Input**: 'It should be connected with my theme-personalize tools ... the whole theme and re-design should adhere to a defined design system easy customizable throughout the personalizer.' Typography is part of the system (colour palette + typography).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Design tokens v2: OKLCH colour + typography tokens (US-005, Priority: P1)

As Benjamin, the site owner, I want one token layer that controls colour, typography, radius, spacing and motion, so that the personalizer and Feeling Lucky can restyle the whole site safely.

Semantic tokens (bg, surface, ink, muted, accent, accent-ink, focus, border, fx-*) in OKLCH with fallbacks; --font-display/--font-body/--font-mono, fluid --step-* scale, tracking; Tailwind v4 @theme inline mapping; the 10 legacy keys kept as aliases so old presets still import.

**Independent Test**: Vitest: transpiler output, alias mapping, contrast clamp. ESLint rule/grep check for raw colour literals in components.

**Acceptance Scenarios**:
1. **Given** a theme design.md with typography fields, **When** the transpiler runs, **Then** CSS custom properties for fonts and scale are emitted  
   _id: `us-005-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** an old preset with only the 10 legacy keys, **When** it is imported, **Then** the site renders with no missing tokens  
   _id: `us-005-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
3. **Given** any generated palette, **When** text tokens are computed, **Then** contrast is >= 4.5:1 for body text  
   _id: `us-005-ac3` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### User Story 2 - Personalizer controls typography as well as colour (US-006, Priority: P2)

As Benjamin, the site owner, I want to pick font pairings and a type scale in /theme-personalize next to the colour seed, so that I can change the whole design system at will.

ThemeTuner gets a typography panel (vetted self-hosted pairings, scale ratio, tracking). design.md export/import includes typography. Saving stays local/PR-based (Vercel FS is read-only).

**Independent Test**: RTL tests for the panel; e2e for export/import; pixel-gate scenario theme-typography-switch.

**Acceptance Scenarios**:
1. **Given** I am on /theme-personalize, **When** I choose a different font pairing, **Then** every page preview updates its display and body fonts  
   _id: `us-006-ac1` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
2. **Given** I export design.md, **When** I import it in another browser, **Then** colour and typography both restore  
   _id: `us-006-ac2` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_
3. **Given** the site is deployed on Vercel, **When** I press save, **Then** the UI explains saving is local or via PR, and nothing errors  
   _id: `us-006-ac3` (maps to a test name and, for UI, a pixel-gate `acceptance.md` heading)_

---

### Edge Cases

- Preset missing typography: defaults apply.
- User-chosen seed produces low contrast: ink is adjusted until AA passes; the UI shows the corrected ratio.
- Browser without OKLCH support: hex fallbacks render.
- Saved theme in localStorage applied before paint to avoid flash (inline script).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The token layer MUST define semantic colour tokens: `--bg`, `--surface`, `--surface-2`, `--ink`, `--ink-muted`, `--ink-subtle`, `--accent`, `--accent-ink`, `--focus`, `--border`, `--border-strong`, `--fx-1`, `--fx-2`, authored in OKLCH with sRGB hex fallbacks.
- **FR-002**: The token layer MUST define typography tokens: `--font-display`, `--font-body`, `--font-mono`, a fluid scale `--step--1 .. --step-5` (clamp), `--tracking-display`, `--leading-body`, `--measure`.
- **FR-003**: The token layer MUST define `--radius-*`, `--space-*`, `--shadow-*`, `--ease-out` (`cubic-bezier(0.22,1,0.36,1)`), `--dur-1..3` (140/180/240 ms).
- **FR-004**: The 10 legacy keys (primary_bg ... border_accent) MUST map to the new tokens as aliases so existing presets and design.md files import unchanged.
- **FR-005**: `scripts/transpile-current-theme.mjs` MUST emit typography variables from design.md `typography` YAML.
- **FR-006**: Tailwind v4 MUST consume tokens via `@theme inline`; components MUST NOT use raw colour literals or arbitrary colour values (lint check).
- **FR-007**: Theme generation MUST clamp text/background pairs to WCAG AA (4.5:1 body, 3:1 large/UI).
- **FR-008**: Font pairings MUST come from a vetted, self-hosted list (no runtime font CDNs) so pixel-gate and Lighthouse stay deterministic.
- **FR-009**: The personalizer MUST expose typography controls (pairing, scale ratio, tracking) and include them in design.md export/import.
- **FR-010**: Saving a theme on Vercel MUST NOT attempt a filesystem write; it offers download/export or a PR-based flow.

### Constitution checks

- Test-first (I), pixel-gate on Linux (II), tokens only (III), platform first (IV), anti-slop and voice (V), honest content (VI), a11y/perf budgets (VII).

### Key Entities

- Theme (design.md): name, colors, typography, rounded, spacing, components.
- Token: name, value, fallback, role.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Changing only tokens restyles 100% of v2 components (verified by a token-swap e2e on every route).
- **SC-002**: 0 raw colour literals in `src/components/**` (lint).
- **SC-003**: All 9 existing presets import and pass AA after remap.

## Assumptions

- The 9 presets are remapped, not deleted (Benjamin: remap presets onto the new tokens).

## Next Spec Kit steps

`/speckit-clarify` (if open questions remain) -> `/speckit-plan` -> `/speckit-tasks` (tests first) -> `/speckit-implement` -> `/speckit-converge`. Open content questions: see `docs/content/open-questions.md`.
