# LinkedIn teaser draft (SIDE-54)

A local command that turns a published site article into a LinkedIn teaser DRAFT. It prints text. It never posts, and it has no LinkedIn API, token or network code (D-051).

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

## Not built (on purpose)

- The workflow on merge to main that opens a `linkedin-teaser` issue (AC-1).
- The pos-t-er pickup. Any handoff to pos-t-er goes through Fatha.
- Posting or scheduling. Benjamin publishes on LinkedIn himself.

Open question: Q-C1 in [open-questions](./open-questions.md).
