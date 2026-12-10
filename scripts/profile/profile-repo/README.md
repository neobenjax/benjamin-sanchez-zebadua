# Profile repo setup (`neobenjax/neobenjax`)

This folder holds the template files for the GitHub profile repository `neobenjax/neobenjax`.

## Setup steps

1. Create a public repository named `neobenjax/neobenjax` on GitHub.
2. Copy the two files into that repository:
   - `regenerate-readme.yml` -> `.github/workflows/regenerate-readme.yml`
   - `CODEOWNERS` -> `.github/CODEOWNERS` (or `CODEOWNERS`)
3. In `neobenjax/neobenjax`, go to **Settings > Actions > General** and enable **"Allow GitHub Actions to create and approve pull requests"**.
4. (Optional) Set a repository variable named `SITE_REF` (for example `version2` before launch; it defaults to `main` when unset). You can also pass `site_ref` when triggering the workflow manually (leave it blank to use `SITE_REF`, or `main` when unset).

## How it works

- Run the **Regenerate profile README** workflow manually once (or wait for the daily schedule at 07:41 UTC). The first `README.md` arrives as a pull request on `bot/update-profile-readme` for you to review and merge.
- Your pinned GitHub repositories on your profile drive the **Current projects** list automatically in pin order. Adding, removing, or reordering pins updates the next PR with no manual edits.
- No email address is ever written to `README.md` or committed to the profile repository. Commits are authored by `github-actions[bot]`.
