# Tasks: Design tokens v2 and personalizer typography (SIDE-41, SIDE-42)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin or Cody before merge.

- [ ] **T201** [test] `src/test/v2/tokens.test.ts` (5 tests: OKLCH conversion, legacy alias coverage, 9 presets AA + pairing, fluid scale, pairing size).
- [ ] **T202** [impl] `src/lib/tokens.ts`: `hexToOklch`, `toV2Vars`, `LEGACY_ALIAS`, `FONT_PAIRINGS`, `PRESET_TYPOGRAPHY`, `resolveTypography`, `typeScale`, `typographyVars`, `applyVars`.
- [ ] **T203** [impl] `src/app/fonts.ts` (next/font self-hosted, only the `signal` pairing preloaded) and `fontVariables` on `<html>`; drop the Inter import.
- [ ] **T204** [impl] `src/app/v2.css` `:root` SSR defaults that alias the legacy variables; `globals.css` body uses `--font-body`, headings `--font-display`.
- [ ] **T205** [impl] New default theme `config/themes/signal-paper.md` and `currentdesigntheme.md` (Signal Paper, light, one cobalt accent) + `pnpm transpile:theme`.
- [ ] **T206** [test] `src/test/v2/typographyMd.test.ts`: design.md export/import round-trips typography (us-006-ac2).
- [ ] **T207** [impl] `designSystemMd.ts`: `typographyComment()` / `readTypographyComment()` (`<!-- bsz:typography {...} -->`).
- [ ] **T208** [test] `src/test/v2/themeSync.test.ts`: POST `/api/theme/sync` with `VERCEL=1` returns 409 `{readOnly:true, hint}` (us-006-ac3).
- [ ] **T209** [impl] Route guard in `src/app/api/theme/sync/route.ts`; ThemeContext shows `saveNotice`.
- [ ] **T210** [impl] ThemeContext: `typography`, `setTypography`, apply `toV2Vars` + `typographyVars` on every theme change; persist typography with the theme.
- [ ] **T211** [test] RTL: ThemeTuner typography panel (pairing select, ratio select, tracking range) updates `--font-display` on `<html>` (us-006-ac1). Not in the reference implementation yet.
- [ ] **T212** [impl] ThemeTuner typography panel using `FONT_PAIRINGS` and `SCALE_RATIOS`; show `saveNotice` near the save button.
