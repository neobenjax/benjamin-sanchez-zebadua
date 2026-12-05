# Tasks: Design tokens v2 and personalizer typography (SIDE-41, SIDE-42)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin or Cody before merge.

- [x] **T201** [test] `src/test/v2/tokens.test.ts` (5 tests: OKLCH conversion, legacy alias coverage, 9 presets AA + pairing, fluid scale, pairing size).
- [x] **T202** [impl] `src/lib/tokens.ts`: `hexToOklch`, `toV2Vars`, `LEGACY_ALIAS`, `FONT_PAIRINGS`, `PRESET_TYPOGRAPHY`, `resolveTypography`, `typeScale`, `typographyVars`, `applyVars`.
- [x] **T203** [impl] `src/app/fonts.ts` (next/font self-hosted, only the `signal` pairing preloaded; `next/font/local` since D-043) and `fontVariables` on `<html>`; drop the Inter import.
- [x] **T204** [impl] `src/app/v2.css` `:root` SSR defaults (including `--shadow-1..3`, FR-003); `globals.css` `@theme inline` mapping for v2 tokens (FR-006), body `--font-body`, headings `--font-display`.
- [x] **T205** [impl] New default theme `config/themes/signal-paper.md` and `currentdesigntheme.md` (Signal Paper, light, one cobalt accent, Bricolage Grotesque / Public Sans / JetBrains Mono) + `scripts/transpile-current-theme.mjs` pure `transpile()` emitting typography vars (FR-005) + `pnpm transpile:theme`.
- [x] **T206** [test] `src/test/v2/typographyMd.test.ts`: design.md export/import round-trips typography (us-006-ac2).
- [x] **T207** [impl] `designSystemMd.ts`: `typographyComment()` / `readTypographyComment()` (`<!-- bsz:typography {...} -->`).
- [x] **T208** [test] `src/test/v2/themeSync.test.ts`: POST `/api/theme/sync` with `VERCEL=1` returns 409 `{readOnly:true, hint}` (us-006-ac3).
- [x] **T209** [impl] Route guard in `src/app/api/theme/sync/route.ts`; ThemeContext shows `saveNotice`.
- [x] **T210** [impl] ThemeContext: `typography`, `setTypography`, apply `toV2Vars` + `typographyVars` on every theme change; persist typography with the theme.
- [x] **T211** [test] RTL: ThemeTuner typography panel (pairing select, ratio select, tracking range) updates `--font-display` on `<html>` (us-006-ac1).
- [x] **T212** [impl] ThemeTuner typography panel using `FONT_PAIRINGS` and `SCALE_RATIOS`; show `saveNotice` near the save button.
