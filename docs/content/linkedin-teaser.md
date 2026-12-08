# LinkedIn teaser draft (SIDE-54)

A local command that turns a published site article into a LinkedIn teaser DRAFT. It prints text. It never posts, and it has no LinkedIn API, token or network code (D-051). A separate workflow can open an issue with the draft (see below).

## Run it

```bash
pnpm teaser:draft 002-digital-identity-infrastructure
pnpm teaser:draft https://benjaminsz.com/articles/003-intentionality-and-milestones
pnpm teaser:draft <slug> --hashtags            # add up to 3 hashtags from the article's own tags
pnpm teaser:draft <slug> --out .linkedin-drafts/<slug>.txt   # write a file (git-ignored folder)
pnpm teaser:draft <slug> --out <file> --force  # overwrite an existing file
pnpm teaser:draft <slug> --out <file> --dry-run  # print it, write nothing (still refuses if the file exists)
```

The draft goes to stdout. Notes go to stderr. Exit code 0 is a good draft, 1 is a refusal, 2 is an unexpected error.

## What the draft contains

1. The article title.
2. The front matter `summary`. If there is none, the `description`. If there is none, the first plain paragraph, cut at a sentence end under 400 characters. If even the first sentence is longer than that, it stops and asks for a summary in the front matter instead of cutting mid-sentence.
3. `Read the full article on my site: https://benjaminsz.com/articles/<slug>` (the only link, never a first comment).
4. With `--hashtags`: up to three hashtags from the article's own tags.

Nothing else is added. No dates, no claims, no calls to action beyond the link.

## What it refuses

- A slug or URL that is not `https://benjaminsz.com/articles/<slug>` (other hosts, paths, `..`, query strings).
- Drafts, `authorship: needs-verification` posts, posts with no date, and posts that already started on LinkedIn (`source: linkedin` or a `linkedinUrl`).
- A draft whose text is not found in the article, or that breaks the voice rules: em or en dash, a banned word from [voice-and-tone](../design/voice-and-tone.md), "hire me", or more than 3000 characters.

## The issue workflow (D-055)

When a new article is merged, `.github/workflows/linkedin-teaser-issue.yml` opens a GitHub issue that holds the draft. It never posts anywhere.

- **Trigger:** a push to `version2` or `main` that changes `content/articles/**`. Only files ADDED in that push count. Edits, renames and deletes do nothing. `README.md` and sub folders are ignored.
- **What it does:** runs the same draft tool on each new article (`scripts/linkedin-teaser-issue.mjs`), then creates one issue titled `LinkedIn teaser draft: <slug>` with the label `linkedin-teaser` (the label is created on first use). The body has the article link and the draft in a code block, so mentions and issue numbers in it notify nobody.
- **No duplicates:** each issue carries a hidden marker, `<!-- linkedin-teaser:slug=<slug> -->`. Before creating an issue the script checks every issue with that label, open or closed. If the marker is there it skips the article. A closed issue is never reopened. Runs are queued one at a time, so two pushes cannot race.
- **When there is no issue:** the tool refuses a draft, a `needs-verification` post, a post already on LinkedIn, or a draft that breaks the voice rules. Then the run logs `skip <slug>: <reason>` and creates nothing. Fix the article and run `pnpm teaser:draft <slug>` by hand.
- **Permissions:** `contents: read` and `issues: write`, with the built-in `GITHUB_TOKEN` only. No other secrets. The script only talks to the issues and labels API of this repo, and tests check that. Installing packages (`pnpm install --frozen-lockfile --ignore-scripts`) is the only other network use, the same as in CI.
- **Try it without touching GitHub:** `BEFORE_SHA=<sha> AFTER_SHA=<sha> node scripts/linkedin-teaser-issue.mjs --dry-run` prints the issue it would open and makes no API calls.
- **If something fails:** one failed article does not stop the others. The job logs GitHub's reason for each failure (for example when Actions is not allowed to create issues), then ends red. Re-running is safe, because the marker stops duplicates. If more than 2000 issues carry the label, the script stops with an error instead of guessing.
- **A known limit:** if GitHub gives no usable "before" commit (a brand new branch, or a force push), the script compares only with the parent of the newest commit, so an article added in an earlier commit of that same push could be missed. Normal squash and merge-commit pushes to `version2` or `main` are fine. Run `pnpm teaser:draft <slug>` by hand for any missed article.
- **First merge note:** the workflow file must be on `version2` (or `main`) before an article is added, so articles merged earlier get no issue. Run `pnpm teaser:draft <slug>` for those.

## Not built (on purpose)

- The pos-t-er pickup. Any handoff to pos-t-er goes through Fatha.
- Posting or scheduling. Benjamin publishes on LinkedIn himself.

Open question: Q-C1 in [open-questions](./open-questions.md).
