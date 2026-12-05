# Design system v2 (tokens)

Spec: [specs/002-design-tokens-v2/spec.md](../../specs/002-design-tokens-v2/spec.md). Rule: components use tokens only (constitution III).

## Layers

1. **Theme files** (`currentdesigntheme.md`, `config/themes/*.md`): design.md YAML with `colors`, `typography`, `rounded`, `spacing`, `components`.
2. **Transpiler** (`scripts/transpile-current-theme.mjs`): emits CSS custom properties. v2 adds typography and motion.
3. **Semantic tokens** (CSS): what components use.
4. **Tailwind v4 `@theme inline`**: utilities such as `bg-surface`, `text-ink`, `font-display` map to tokens.
5. **Runtime** (`ThemeContext`): personalizer and Feeling Lucky set the same variables; saved themes apply before paint.

## Semantic tokens

| Group | Tokens |
|---|---|
| Colour | `--bg`, `--surface`, `--surface-2`, `--ink`, `--ink-muted`, `--ink-subtle`, `--accent`, `--accent-ink`, `--focus`, `--border`, `--border-strong`, `--fx-1`, `--fx-2` (OKLCH + hex fallback) |
| Type | `--font-display`, `--font-body`, `--font-mono`, `--step--1..--step-5` (fluid clamp), `--tracking-display`, `--leading-body`, `--measure` |
| Shape/space | `--radius-1..3`, `--space-1..8`, `--shadow-1..2` |
| Motion | `--ease-out: cubic-bezier(0.22,1,0.36,1)`, `--dur-1: 140ms`, `--dur-2: 180ms`, `--dur-3: 240ms` |

## Legacy aliases (kept so the 9 presets still import)

| Legacy key | CSS var today | v2 token |
|---|---|---|
| primary_bg | `--color-primary` | `--bg` |
| secondary_bg | `--color-secondary-bg` | `--surface-2` |
| surface_card | `--color-surface` | `--surface` |
| text_primary | `--color-text-primary` | `--ink` |
| text_secondary | `--color-text-secondary` | `--ink-muted` |
| text_muted | `--color-text-muted` | `--ink-subtle` |
| accent | `--color-accent` | `--accent` |
| slate_steel | `--color-secondary` | `--border-strong` |
| border_subtle | `--border-subtle` | `--border` |
| border_accent | `--border-accent` | `--focus` |

## Typography pairings (vetted list, self-hosted)

Chosen in M1 with UI UX Pro Max-style generation and critique; fonts are committed in `src/fonts/` and loaded with `next/font/local` (D-043; see `src/fonts/README.md` for sources and licences); every pairing must pass Gate 1 at 390px with the longest headline. At most 2 families + a scoped mono for the console and code.
