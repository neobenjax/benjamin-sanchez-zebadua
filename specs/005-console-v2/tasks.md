# Tasks: Console v2: a real build log (SIDE-46)

Order: every `test` task before the `impl` task it covers. `[decide]` items need Benjamin or Cody before merge.

- [ ] **T501** [test] `frontPage.test.tsx` > BuildConsole: region "Build log" renders every `CONSOLE_LINES` text and each line has a GitHub source URL.
- [ ] **T502** [impl] `src/data/console.ts` and `BuildConsole.tsx` (inverted ink panel, line numbers, `[ok]/[run]/[info]` tags, stagger reveal, caret).
- [ ] **T503** [test] us-010-ac1/ac2: unit test for a typing reducer (`src/lib/consoleScript.ts`): given lines and a tick, returns visible text; reduced motion returns the full transcript; it stops after the last line (no loop).
- [ ] **T504** [impl] Progressive typing on top of the static markup (server HTML always has the full text); IntersectionObserver pauses it off-screen. `?pg=1` shows the final frame (us-010-ac3).
- [ ] **T505** [later] SIDE-58 regenerates `src/data/console.ts` from the GitHub API at build time.
