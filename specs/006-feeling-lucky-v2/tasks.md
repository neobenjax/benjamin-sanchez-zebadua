# Tasks: Feeling Lucky re-rolls palette and type (SIDE-43)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin or Cody before merge.

- [ ] **T601** [test] `src/test/v2/feelingLucky.test.ts` (3 tests: different palette + pairing, wipe via View Transition, reduced motion = instant).
- [ ] **T602** [impl] `src/lib/feelingLucky.ts` (`pickLucky`, `runWithWipe`) and `feelingLucky()` in ThemeContext.
- [ ] **T603** [impl] Wipe CSS: `html[data-transition="wipe"]::view-transition-new(root)` clip-path inset animation, `--dur-wipe: 620ms`.
- [ ] **T604** [test] us-007-ac3: a lucky theme is session-only. Test: after `feelingLucky()`, `localStorage` theme is unchanged and `sessionStorage` holds the lucky theme. Not in the reference implementation (it still writes localStorage through `applyPreset`).
- [ ] **T605** [impl] Store lucky results in sessionStorage; on load prefer sessionStorage > localStorage > file theme. Add "Back to default" in the personalizer.
- [ ] **T606** [decide] Placement (D-023, proposed): the trigger lives in the nav as a small pill, always available; the old floating delayed button is removed. Cody confirms with Benjamin in review.
