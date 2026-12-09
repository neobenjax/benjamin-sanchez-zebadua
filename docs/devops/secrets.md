# Secrets and access

| Secret / access | Needed for | Status | How to set |
|---|---|---|---|
| `LINEAR_API_KEY` (Actions secret) | Linear sync from PR keys (US-024, M4) | Not set | Benjamin: Linear > Settings > Account > Security & access > Personal API keys > New key (workspace `benjamin-personal-projs`; read/write issues). Then GitHub repo > Settings > Secrets and variables > Actions > New repository secret `LINEAR_API_KEY`. Fatha has no tool that can write Actions secrets. |
| Profile repo write token | `neobenjax/neobenjax` README automation (US-025, M4) | Generator and dry-run workflow exist (SIDE-61); nothing publishes yet, and the token is still needed only when Benjamin approves publishing | Fine-grained PAT or GitHub App with Contents: read/write on `neobenjax/neobenjax` only, stored as `PROFILE_REPO_TOKEN`. |
| Repo setting: Allow GitHub Actions to create and approve pull requests | GitHub projects sync PRs (US-022, M4) | On (turned on by Benjamin on Dec 9, 2026, 7:46 AM ET; Q-GH1) | GitHub repo > Settings > Actions > General > Workflow permissions > Allow GitHub Actions to create and approve pull requests. |
| `SYNC_PR_TOKEN` (optional Actions secret) | So sync PRs start CI automatically (US-022) | Not set, not needed yet | Fine-grained PAT or GitHub App with contents and pull-requests write, stored as `SYNC_PR_TOKEN` if maintainers want sync PRs to trigger CI without closing and reopening. |
| Vercel | Previews | `version2` only; PR and feature-branch builds skipped (D-040) | Optional: a Vercel connector so Fatha can read deployment status (read-only use). |
| Never | API keys for image models | - | Illustrations go through Antigravity with Benjamin's subscription only. |
