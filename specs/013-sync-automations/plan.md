# Implementation plan: LinkedIn teaser draft (SIDE-54, US-018)

**Spec**: [spec.md](./spec.md) | **Tasks**: [tasks.md](./tasks.md) | **Date**: 2026-12-05

**Depends on**: PR #20 (SIDE-53, canonical article URLs). This branch starts from it.

**Stack**: Node 24 ES module in `scripts/`, `gray-matter`, Vitest 4. No UI, no nav, no pixel changes.
**Constitution gates**: I test-first, V anti-slop + plain voice, VI honest content.

## Approach

- `scripts/linkedin-teaser.mjs` takes a slug or `https://benjaminsz.com/articles/<slug>` and builds the draft from `content/articles/<slug>.md`. It mirrors the site's published rules (no drafts, no `authorship: needs-verification`, a date is required, hardened `gray-matter` engines) because node cannot import the TypeScript loader. A test checks both lists match on the real content.
- Draft text: title, blank line, body, blank line, `Read the full article on my site: <canonical link>`. The body is the front matter `summary`, else `description`, else the first plain paragraph cut at a sentence end (at most 400 characters). `--hashtags` adds up to three hashtags built from the article's own tags.
- Safety: `verifyProvenance` checks every part of the draft against the article's own text; `lintTeaser` applies `docs/design/voice-and-tone.md` (dashes, banned words, "hire me", 3000 characters). Either failure stops the command with exit code 1 and no output on stdout.
- Output: stdout by default; `--out <file>` writes a file (`--force` to overwrite, `--dry-run` to write nothing). `.linkedin-drafts/` is git-ignored as the suggested folder.
- Hard rules, tested on the source: only `node:fs`, `node:path`, `node:url` and `gray-matter` are imported; no network, `process.env`, tokens, LinkedIn API, or child processes; not referenced from any workflow.

## Files

- `scripts/linkedin-teaser.mjs`, `scripts/linkedin-teaser.test.mjs`, fixtures in `src/test/fixtures/teaser/`, `package.json` (`teaser:draft`), `.gitignore`.
- Docs: `docs/content/linkedin-teaser.md`, D-051, Q-C1.

## Not in this plan

- The merge-to-main workflow that opens a `linkedin-teaser` issue (AC-1) and the pos-t-er pickup. Any handoff to pos-t-er goes through Fatha.
- Posting, scheduling, link-in-first-comment, or any LinkedIn API call.
