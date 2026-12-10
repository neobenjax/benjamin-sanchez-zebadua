# Content PR Contract

This contract defines how content bots (Jobber for experience and pos-t-er for posts) open pull requests into this repository. Any handoff between bots goes through Fatha.

## Branches and allowed paths

Every content PR targets `version2` (never `main`) and uses a `content/` branch name matching `[a-z0-9][a-z0-9-]*` after the prefix:

| Content type | Owner | Branch pattern | Allowed file changes |
|---|---|---|---|
| Experience | Jobber | `content/experience/<name>` | Modify (`M`) `content/experience/experience.yaml` only |
| Post | pos-t-er | `content/post/<name>` | Add (`A`) or modify (`M`) one `content/articles/<slug>.md` and images directly under `public/images/posts/<slug>/` (`.jpg`, `.jpeg`, `.png`, `.webp`, `.avif` only) |

Article slugs must match `^[A-Za-z0-9][A-Za-z0-9_-]*$`. Deleting or renaming `experience.yaml` or any article is not allowed.

## Experience schema (`content/experience/experience.yaml`)

Top-level object (strict, no unknown keys):

| Field | Type | Required | Notes |
|---|---|---|---|
| `version` | `1` | yes | Must be `1` |
| `roles` | array of role objects | yes | Unique `id` per role |
| `languages` | array of language objects | no | `name`, `level`, `confirm` (defaults to `true`) |

Role object (strict):

| Field | Type | Required | Notes |
|---|---|---|---|
| `id` | string | yes | Kebab-case, unique across `roles` |
| `title` | string | yes | Non-empty |
| `company` | string | yes | Non-empty |
| `location` | string | no | Non-empty |
| `start` | `YYYY-MM` | no | Must be on or before `end` |
| `end` | `YYYY-MM` or `"present"` | yes | |
| `nature` | `"employment" \| "open-source" \| "education"` | yes | |
| `confirm` | boolean | no | Defaults to `true`; only `confirm: true` entries show in production |
| `summary` | string | no | Non-empty |
| `acting` | array | no | `{ title, start (YYYY-MM), end (YYYY-MM), approximate? }` |
| `achievements` | array | no | `{ text, metric?, source?, confirm }` (defaults to `[]`) |
| `skills` | string[] | no | Non-empty strings (defaults to `[]`) |
| `links` | array | no | `{ label, href (https://) }` (defaults to `[]`) |

### Experience rules (R1 to R9)

- **R1 (Product Owner)**: Never write "Product Manager"; use "Product Owner".
- **R2 (BBVA titles)**: BBVA `title` must be `"Senior Software Developer"` and `acting` titles may only be `"Jr Tech Lead"` or `"Tech Lead"`.
- **R3 (CanData-MCP)**: CanData `title` must be `"Project Lead & Solutions Architect"`, `nature` must be `"open-source"`, and `end` must be `"present"`.
- **R4 (AI tools)**: Only `"Google Gemini"` and `"GitHub Copilot"` may be named as AI tools (bare `"Gemini"` or `"Copilot"` and other tool names are rejected).
- **R5 (French level)**: French language `level` must be `"Introductory"`.
- **R6 (Honest numbers)**: Any confirmed achievement with a number (`metric`, `%`, or `<n>x`) must have a non-empty `source`.
- **R7 (Plain voice)**: No em dashes, en dashes, or banned words from [voice-and-tone.md](../design/voice-and-tone.md).
- **R8 (IDs and dates)**: Role IDs must be unique and `start` must be on or before `end` for roles and acting entries.
- **R9 (CanData pay label)**: CanData-MCP must never be labelled `"unpaid"` or `"un-paid"` in any role text field.

## Article front matter (`content/articles/<slug>.md`)

YAML front matter is strict (unknown keys such as typos like `coverimage` fail validation):

| Field | Type | Required | Notes |
|---|---|---|---|
| `title` | string | yes | Non-empty; voice rules apply |
| `date` | `YYYY-MM-DD` | yes | Quoted text, `"YYYY-MM-DD"`, a real calendar date; unquoted YAML dates are rejected with the message: `date must be quoted text like "2026-04-29"` |
| `description` | string | yes | Non-empty; voice rules apply |
| `summary` | string | yes | Non-empty; voice rules apply |
| `source` | `"site" \| "linkedin"` | no | Origin of the post |
| `category` | string | no | Voice rules apply |
| `author` | string | no | Non-empty; voice rules apply |
| `type` | `"article"` | no | |
| `tags` | string[] | no | Non-empty items; voice rules apply |
| `coverImage` | string | no | Starts with `/images/`, no `..`, `://`, `\`, or `licdn`, ends in `.jpg`, `.jpeg`, `.png`, `.webp`, or `.avif` (no `.svg`); file must exist under `public/` |
| `coverAlt` | string | conditional | Required and non-empty whenever `coverImage` is set; voice rules apply |
| `linkedinUrl` | string | no | `https://` URL on `linkedin.com` or a subdomain |
| `status` | `"draft" \| "published"` | no | `draft` hides the post from the live site |
| `authorship` | string | no | `"needs-verification"` hides the post from the live site |

Body checks:
- Markdown images pointing to `/images/...` must have non-empty alt text and the file must exist under `public/`.
- Raw `<script`, `<iframe`, and `javascript:` are rejected.
- Sentences pairing CanData or Canadian Open Data with `unpaid` are rejected.
- Wording rules (dashes, banned words, Product Owner, AI tool names) run on the body for articles added or modified in the PR.

## Opening a content PR and PR template

Open a PR against `version2` with `?template=content.md` (which loads [content.md](../../.github/PULL_REQUEST_TEMPLATE/content.md)). Fill in `## What changed`, `## Where the facts come from` (no HTML-comment-only sections), and tick every box under `## Checklist`.

Run `pnpm content:check` locally before pushing.

## What CI checks

The `content-intake` job in [content-intake.yml](../../.github/workflows/content-intake.yml) runs `pnpm content:check` (`scripts/content/pr-guard.mjs`) on `pull_request` (`opened`, `synchronize`, `reopened`, `edited`) targeting `version2`:
1. Validates the `content/` branch name, changed-file allowlist (no symlinks or submodules) against `origin/<base_ref>`, and PR body template sections.
2. Runs `pnpm exec vitest run src/test/contentIntake` with `CONTENT_CHANGED_ARTICLES` set to the changed article slugs (computed for every PR, not only `content/` branches).

If the PR template check fails, edit the PR description to fix the template and the check re-runs by itself; "Re-run jobs" replays the old description.

Sample failure output from running the article validator on a deliberately invalid file:

```text
content/articles/bad-sample.md is not valid (6 problems):
  - date: date must be a valid YYYY-MM-DD calendar date.
  - frontMatter: Unrecognized key: "coverimage"
  - title: "Product Manager" is not allowed. Use "Product Owner".
  - description: banned word "robust" is not allowed in site copy.
  - description: only "Google Gemini" and "GitHub Copilot" may be named as AI tools.
  - summary: CanData-MCP must not be labelled "unpaid".
Fix the file and push again.
```

## What content PRs must never do

- Target or push to `main`.
- Touch files outside the allowed paths (`src/`, `scripts/`, `.github/`, `docs/`, `package.json`, lockfiles, `pixel-gate/`, other articles, or `public/` outside `public/images/posts/<slug>/`).
- Flip `confirm` to `true` without Benjamin's written OK linked in the PR.
- Label CanData-MCP as unpaid.
- Name AI tools other than Google Gemini and GitHub Copilot.
- Add `.svg` images.
- Publish to LinkedIn (teasers and posts remain drafts for Benjamin).

## Open decisions

Recorded in [D-064](../decision-log.md) and updated with Benjamin's answers on 2026-12-10 08:00 ET ([open-questions.md](open-questions.md) `Q-I1` to `Q-I5`, [D-072](../decision-log.md)):
1. Who may open content PRs and whether the branch prefix is enough or a GitHub label / `CODEOWNERS` rule is wanted. **RESOLVED 2026-12-10 (`Q-I1`, D-072)**: bots and developers may open content PRs using a `content/` branch prefix that works like `chore/`.
2. Whether merging a content PR needs Benjamin's explicit approval each time or only for `confirm: true` flips. **RESOLVED 2026-12-10 (`Q-I2`, D-072)**: Benjamin approves every content PR by default, except specific cases he names.
3. Whether new bot posts must land as `status: draft` first. **RESOLVED 2026-12-10 (`Q-I3`, D-072)**: whether bot posts arrive as drafts is decided per PR.
4. Whether `content-intake` becomes a required check on `version2`. **RESOLVED 2026-12-10 08:21 ET (`Q-I4`, D-075)**: `content-intake` becomes a required check on `version2`. Decided, pending Benjamin applying the ruleset change.
5. How to handle legacy post bodies with older wording (Q-A4). **RESOLVED 2026-12-10 08:21 ET (`Q-I5`, D-075)**: update the older posts to follow the new wording rules, through content PRs he approves.
