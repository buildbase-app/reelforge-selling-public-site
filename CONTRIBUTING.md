# Contributing to the ReelForge store

Thanks for helping. These rules apply to **everyone: maintainers, outside
contributors and AI coding agents** (ours and yours). Pull requests that do
not follow them fail the required `pr-policy` check and cannot be merged;
if they stay non-compliant for 14 days they are closed automatically.

AI agents: read [AGENTS.md](AGENTS.md) first. It repeats the rules below as
a checklist you must follow on every task.

## 1. Before you start

- **Security problem? Do not open an issue.** Report it privately (see
  [SECURITY.md](SECURITY.md)).
- **Question?** See [SUPPORT.md](SUPPORT.md).
- **Every change starts with an issue.** Search first, then open one with the
  issue forms (bug report, feature request, or task). For features, wait until
  a maintainer agrees on the approach (label `status: accepted` or a comment)
  before writing code. This saves your time.
- Be kind. We follow the [Code of Conduct](CODE_OF_CONDUCT.md).

## 2. Branches

Never commit to `main`. `main` is protected: changes reach it only through a
reviewed, green pull request.

| Who        | Branch name                                                                                    | Example                  |
| ---------- | ---------------------------------------------------------------------------------------------- | ------------------------ |
| People     | `<type>/<issue-number>-<short-description>`                                                    | `fix/123-render-timeout` |
| AI agents  | `<agent>/<short-description>` (`claude/`, `codex/`, `copilot/`, `cursor/`, `devin/`, `agent/`) | `claude/caption-presets` |
| Dependabot | `dependabot/…` (automatic)                                                                     |                          |

`<type>` is one of `feat`, `fix`, `docs`, `chore`, `refactor`, `perf`,
`test`, `ci`, `build`, `revert`, `security`, `hotfix` or `release`.
Lowercase letters, digits, `.`, `_` and `-` only. Branches from forks may use
any name. Merged branches are deleted automatically.

## 3. Commits

- Small, focused commits with clear messages. We **squash-merge**, so the pull
  request title becomes the commit on `main`; commit messages inside a PR are
  not checked, but write them well.
- Never commit secrets, keys, tokens, `.env` files, licence keys or personal
  data. Secret scanning with push protection blocks most of them; if one gets
  through, tell a maintainer at once so it can be rotated.
- No internal plans, costs, prospects, outreach or launch drafts in this repo;
  it is public. They belong in the private internal repo.
- AI agents of the maintainers add their attribution trailers
  (`Co-Authored-By: …`). Outside contributors may, but don't have to.

## 4. Pull requests

1. **Target `main`.** Open it as a **draft** until your own checks pass.
2. **Title:** a [Conventional Commit](https://www.conventionalcommits.org/):
   `<type>(optional-scope): <summary>`, for example
   `fix(render): keep the first frame non-empty`. Add `!` for a breaking
   change (`feat(api)!: …`).
3. **Description:** use the template, every section:
   - **Summary**: what and why.
   - **Linked issue**: `Closes #123` (or `Refs #123` for partial work). Required.
   - **How was this tested**: the commands you ran and what you saw.
   - **Checklist**: tick every item marked _(required)_.
   - **AI assistance**: tick exactly one option; if AI was used, name the tool
     and model and say what a person checked.
4. **One thing per pull request.** Keep it under about 500 changed lines
   (lockfiles and generated files excluded). Large PRs get a warning and take
   longer to review; split them.
5. **Tests:** a bug fix includes a test that fails without the fix. Never
   delete, skip or weaken tests to make checks pass.
6. **Checks must be green** and the branch up to date with `main`:
   `pr-policy`, `dependency-review` and `Code Analysis` (CI)
7. **Review:** at least one approval from a code owner (see
   `.github/CODEOWNERS`). New pushes dismiss earlier approvals. All review
   conversations must be resolved.
8. **Merge:** squash merge only, by a maintainer (usually with auto-merge,
   which waits for every check). Nobody pushes to `main` directly.

**Maintainer-only files.** Licence, notice, trademark, governance and CI files
(`LICENSE*`, `NOTICE`, `*LICENSE*.md`, `TRADEMARK.md`, `CONTRIBUTING.md`,
`AGENTS.md`, `CLAUDE.md`, `.github/`) and licence-enforcement code are changed
by maintainers only. If you think one needs to change, open an issue.

## 5. AI-assisted contributions

You may use AI tools. **You are the author and fully accountable** for what you
submit.

1. **Understand it.** If you can't explain what your change does and how it
   fits the system without AI help, don't open the PR.
2. **Disclose it** in the PR template's _AI assistance_ section: the tool and
   model, the extent, and what you checked yourself. Using AI is fine; not
   saying so is not.
3. **Write the description and review replies yourself.** Don't paste raw model
   output into issues, PRs or reviews.
4. **Same gates as everyone:** an agreed issue first, tests that fail without
   your fix, no weakened tests, the contributor agreement.
5. **No unattended agents.** Bots and agents may not open issues, PRs or
   comments here unless a maintainer approved that automation in advance.
6. **Security reports found with AI** must say so, and you must verify them
   before sending. Fabricated reports get the reporter blocked.

Maintainers' own agents follow the stricter checklist in [AGENTS.md](AGENTS.md):
draft PRs, all checks green, disclosure filled, and a human merge.

## 6. Licence of contributions

The store's **code** is source-available under the PolyForm Noncommercial
License 1.0.0 ([LICENSE.md](LICENSE.md)); commercial use needs a commercial
licence from Jagodana LLC. By opening a pull request you confirm that you wrote
the contribution or have the right to submit it, and that it is licensed under
the PolyForm Noncommercial License 1.0.0 and may also be offered by Jagodana LLC
under its commercial licence. The **product name, logo, product copy, images and
videos** on the site are not covered by that licence and may not be reused (see
[TRADEMARK.md](TRADEMARK.md)).
The ReelForge product itself lives in
[reelforge-studio](https://github.com/buildbase-app/reelforge-studio) under its
own licences.

## 7. Development

```bash
npm ci
npm run typecheck && npm run lint && npm test && npx prettier --check .   # must pass before a PR is ready
npx opennextjs-cloudflare build                                           # the Workers build CI runs
```

End-to-end scripts (`scripts/e2e-*.cjs`) run against the **test site only**
(`reelforge-dev.buildbase.app`, BuildBase development environment, Stripe test
keys). Never point them at production. See `DEPLOY_CLOUDFLARE.md` for
environments and deploys.

## 8. What happens to a non-compliant PR

The `pr-policy` bot comments with a numbered list of what to fix and adds the
label `policy: needs-changes`; the check stays red, so the PR cannot be merged.
Fix the title, description or branch and it runs again. After 7 days without a
fix the PR is marked stale; after 14 days it is closed. Closed PRs can be
reopened at any time. Maintainers may also close PRs that don't meet the AI
policy, with an explanation; you can always reply.
