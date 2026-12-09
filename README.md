# Custom Skills

[![Last Commit](https://img.shields.io/github/last-commit/tinyrobotcompany/custom-skills/main)](https://github.com/tinyrobotcompany/custom-skills/commits/main)
[![Open Issues](https://img.shields.io/github/issues/tinyrobotcompany/custom-skills)](https://github.com/tinyrobotcompany/custom-skills/issues)
[![Open PRs](https://img.shields.io/github/issues-pr/tinyrobotcompany/custom-skills)](https://github.com/tinyrobotcompany/custom-skills/pulls)
[![AI Skills](https://img.shields.io/badge/AI-Skills%20Catalog-0A66C2)](https://github.com/tinyrobotcompany/custom-skills)

This repository provides a reusable catalog of custom AI assistant skills.

## Quick Start

1. Clone this repository:
   ```bash
   git clone https://github.com/tinyrobotcompany/custom-skills.git
   cd custom-skills
   ```
2. Link the clone into Codex and Claude (macOS, once per machine):
   ```bash
   bash scripts/install-local-sync.sh    # first sync, plus the monthly LaunchAgent
   ```
   Sync manually right after merging a PR: `bash scripts/sync-local.sh`. As a safety net, the `local.custom-skills.sync` LaunchAgent also runs it once a month (day 1, 09:00; a missed run happens on next wake). Each sync:
   - fast-forwards the clone to `origin/main`, but only while it is on `main`;
   - links `~/.codex/skills` to the clone. An existing `~/.codex/skills` directory, such as an old `rsync` copy, is moved to `~/.codex/skills.backup-<timestamp>` first;
   - links `~/.codex/AGENTS.md` and `~/.claude/CLAUDE.md` to `global-instructions/`, backing up an existing regular file first;
   - links each skill into `~/.claude/skills/` and prunes links to removed skills. A real directory with the same name as a repo skill is never moved or replaced; it is reported as a conflict.

   Failed fetches are retried up to three attempts, with 30 seconds between attempts. Git terminal prompts are disabled so unattended runs do not wait for terminal input. Merge conflicts and link errors are not retried. After a failed sync, the script requests a macOS notification; delivery depends on macOS notification settings and Focus mode. If the notification command fails, a warning is logged and the sync still exits non-zero. The monthly schedule and manual command are unchanged.

   The sync exits non-zero and logs an `ERROR` line if any step fails, including a link that could not be created. The LaunchAgent log is at `~/Library/Logs/custom-skills-sync.log`.
3. Start your assistant runtime and use skills from this catalog.

Do not edit the linked clone directly. Make changes in a worktree **outside** the clone (e.g. `../skills-worktrees/<branch>`) so Codex does not load skills twice, then open a PR.

## Keeping each user's installation up to date

Each user runs Quick Start on their own Mac, from their own clone of this repository. Keep that clone on `main`, with `origin` pointing to `https://github.com/tinyrobotcompany/custom-skills.git`, and keep it free of local edits. Git must be able to fetch without an interactive login. A fork follows its own origin unless the user deliberately configures otherwise.

The default folders are **`~/.codex` and `~/.claude`**, including the leading dots. The installer creates links to the clone, so a successful sync updates the skills available to both assistants. It also installs this repository's global engineering instructions; review them before installing. Existing Codex directories/instruction files are backed up as described above; conflicting real Claude skill directories require manual resolution.

Updates merged on GitHub arrive on each Mac at its next monthly scheduled sync, **not immediately on every GitHub push**. To get an update now, run from that user's clone:

```bash
bash scripts/sync-local.sh
readlink "$HOME/.codex/skills"
readlink "$HOME/.claude/skills/ethical-hacking"
launchctl print "gui/$(id -u)/local.custom-skills.sync"
```

Check the sync command's exit status and `~/Library/Logs/custom-skills-sync.log` for failures. Start a fresh assistant session after syncing if the running session still shows the old skill list. Re-run `bash scripts/install-local-sync.sh` if the clone moves, so the scheduled command points to its new location.

For intentionally non-default folders such as `~/codex` and `~/claude`, the manual script accepts overrides:

```bash
CODEX_HOME="$HOME/codex" CLAUDE_HOME="$HOME/claude" bash scripts/sync-local.sh
```

The supplied macOS installer **does not persist these two overrides** in its LaunchAgent. Its scheduled runs use the default hidden folders. To schedule custom locations, use a separately configured scheduler that sets both variables on every run; setting them only during installation is insufficient. Configure the assistant itself to use the same locations.

The automatic installer is macOS-specific. On other Unix-like systems, the manual sync script can be scheduled with that system's scheduler using an absolute script path, a working Git installation and the intended home/environment; that setup is not installed or verified by this repository's LaunchAgent installer.

## Global Agent Instructions

`global-instructions/AGENTS.md` is the owner's engineering operating model for every agent: rules, the skill routing table, TDD, hooks, CI/CD, Codex review, releases, Azure and iOS delivery, and the stack. `global-instructions/CLAUDE.md` imports it for Claude Code and adds Claude-specific notes. Both are linked into place by `scripts/sync-local.sh`. Run `bash scripts/tests/sync-local.test.sh` after changing the sync scripts.

## How To Use Skills

- Browse available skills in `CATALOG.md`.
- Open each skill's `SKILL.md` to understand trigger conditions, workflow, and constraints.
- Invoke skills in your assistant by:
  - naming the skill directly (for example `$api-design`), or
  - using a request that clearly matches a skill's described use case.
- `.system/` (if present locally) holds Codex's own built-in skills, which Codex installs and updates itself. It is not part of this catalog and is ignored by git.

## Security and Compliance Plugin

Package just the ethical-hacking, GDPR and EU AI Act skills for Claude Code and Codex:

```sh
node scripts/build-security-plugin.mjs
```

This produces a self-contained plugin and local marketplace under ignored `.artifacts/`, preserving the existing skills as the source of truth. See [build, installation and validation instructions](plugins/security-and-compliance/README.md). The build does not install plugins or change assistant settings.

Package tests: `node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-include=scripts/build-security-plugin.mjs scripts/tests/build-security-plugin.test.mjs`.

On approved merges to main, the publishing workflow waits for CI and security, then opens a generated update PR in [tinyrobotcompany/plugins](https://github.com/tinyrobotcompany/plugins). It never merges that PR. Activation requires the credentials and merge order in [publishing operations](docs/plugin-publishing.md).

## Assistant Compatibility

- Skills in this repository are designed to be interchangeable across Codex, Claude, and GitHub Copilot agent workflows.
- Trigger phrases and exact behavior can vary by runtime, but the skill structure (`SKILL.md`, `references/`, `scripts/`, `assets/`) remains portable.
- For best results, validate new or changed skills in each assistant environment where you plan to use them.

## Repository Layout

- `CATALOG.md`: high-level skill catalog/index.
- `<skill-name>/SKILL.md`: primary instructions for each skill.
- `<skill-name>/references/`: supporting standards, templates, and source-backed guidance.
- `<skill-name>/scripts/`: helper scripts used by some skills.
- `<skill-name>/assets/`: images or static assets used by some skills.
- `.system/`: not tracked. Codex writes its built-in skills there in the local clone.

## Contributing and Authoring

Contributions are welcome. If you want to add a new skill or improve an existing one:

1. Fork this repository (or create a branch if you already have write access).
2. Make your changes in the relevant skill folder.
3. Keep the main instructions in `SKILL.md`.
4. Add or update `references/` content for non-obvious or source-backed guidance.
5. Keep helper scripts scoped and repeatable.
6. Update `CATALOG.md` if you add, remove, or repurpose a skill.
7. Validate your change in local runs for the assistants you support (Codex, Claude, and/or GitHub Copilot).
8. Open a pull request that includes:
- what changed
- why it changed
- how you validated it
- any behavior changes or migration notes users should know

## Compatibility and Scope

- This repository stores skill content; execution happens when consumed by an assistant runtime (such as Codex, Claude, or GitHub Copilot).
- Skill behavior can vary with runtime updates; validate important changes in your environment.

## License

Licensed under the [MIT License](LICENSE). Copyright (c) 2026 Tiny Robot Company.

## Codex PR Review

Every PR targeting `main` gets a `Codex Review` check (`.github/workflows/codex-pr-review.yaml`, copied from `tinyrobotcompany/Tempo`). It runs when the PR is opened, reopened or marked ready for review, and again on every push.

- It runs on `pull_request_target` from the trusted base commit. PR-head code is never executed, and changes to the workflow only take effect after they merge to `main`.
- It fails closed when the `OPENAI_API_KEY` secret is missing, the API call fails, the output is incomplete or invalid, the head/base changes during the review, the diff exceeds 120,000 characters (split the PR instead), or there are Critical/High findings.
- Setup: add the repository secret with `gh secret set OPENAI_API_KEY -R tinyrobotcompany/custom-skills` (it prompts for the value). An optional repository variable, `CODEX_REVIEW_MODEL`, overrides the default `gpt-5.5`.
- Offline tests: `node --test .github/scripts/*.test.mjs`.

## Weekly Usage Report

`tools/usage-report` emails a weekly token and cost report every Monday at 08:00, covering the previous Monday-to-Sunday week. It sends through Apple Mail using the Mac's default Mail account. It reads only local files and GitHub Actions logs:

| Source | Data | Cost shown |
|---|---|---|
| Claude Code | `~/.claude/projects/**/*.jsonl`. Each reply is counted once; sub-agent and workflow agents are counted separately | API-equivalent estimate. Not the bill when Claude Code is covered by a plan or seat |
| Codex CLI | `~/.codex/sessions/**/*.jsonl`. Each response is counted once, plus the latest 7-day plan-limit reading | API-equivalent estimate. Not the bill on a ChatGPT plan |
| Codex PR reviews | `Codex PR Review` run logs in the configured repositories, read via `gh` | Estimated OpenAI API cost (billed to the API account) |

The report shows the week, the change on the previous week, month to date, and the split by project and model. It also lists warnings, such as runs without usage data or models with no price. Prices come from `tools/usage-report/pricing.json`, which records the official pricing pages and the date they were read. Update that file through a PR when prices change.

Setup (once per Mac):
```bash
bash scripts/install-usage-report.sh --to you@example.com   # optional: --repo owner/name (repeatable)
node tools/usage-report/bin/usage-report.mjs                # preview the report without sending
node tools/usage-report/bin/usage-report.mjs --send --force # send now (macOS asks once to allow controlling Mail)
```
- The recipient lives only in `~/.config/usage-report/config.json` (mode 600), never in this repository.
- `state.json` stops a week from being emailed twice.
- `review-cache.json` stores each finished review run's usage, so its log is downloaded only once.
- The log is at `~/Library/Logs/usage-report.log`.
- Tests: `node --test tools/usage-report/test/` and `bash scripts/tests/install-usage-report.test.sh`.

## Repository checks and releases

Use Node.js 22 and Git. Source validation runs on macOS because the existing installer tests require plutil and BSD stat; marketplace validation runs on Linux. Once per clone, run `sh scripts/setup-hooks.sh`; confirm `git config core.hooksPath` reports `.githooks` in each worktree. The pre-commit hook tests the staged snapshot. CI uses the same `sh scripts/test.sh` command. Empty suites, missing tools, failing tests or Node line coverage below 80% fail validation. Run `sh scripts/security.sh` for checksum-verified Gitleaks history/staged scanning, dependency audit where present and action/permission policy checks. CodeQL and its high-severity SARIF gate run in GitHub Actions. On pull requests, Security Audit Required runs the base commit's copies of `security.sh`, the workflow-policy check, the scanner installer and the SARIF gate against the PR checkout, so a PR cannot weaken the audit that gates it.

| Trigger | Visible checks |
| --- | --- |
| Feature branch push | Branch Validation; Branch Security Scan |
| PR to main | Branch Name; PR Title (Conventional Commits); CI Required; Security Audit Required; Codex Review; Code scanning results |
| Main push | CI Required; Security Audit Required; Code scanning results |
| CI success on main | Create Release, after successful security validation |
| Required-check configuration changes on main | Apply Required Checks |

A typical PR displays eight checks including its branch checks. Exactly five are required: Branch Name, PR Title (Conventional Commits), CI Required, Security Audit Required and Codex Review. The ruleset is strict, allows no bypass and requires a PR with resolved conversations; a sole maintainer need not approve their own PR. `ensure-codex-ruleset` applies only the exact approved ruleset: `scripts/ruleset.mjs` refuses any spec whose checks are not bound to GitHub Actions (integration 15368) or whose pull request, deletion, force-push or enforcement settings differ. Branch Name and PR Title run on `pull_request_target` from the base branch, and the changeset gate runs the base commit's policy script, so a PR cannot edit the checks that gate it. Codex review uses trusted base scripts and the exact head diff, fails closed, and runs on opening, reopening, every push and ready-for-review. It uses OPENAI_API_KEY only in its provider step, defaults to gpt-5.5 and accepts CODEX_REVIEW_MODEL as an optional variable. The bootstrap PR adding that workflow needs human review because its base does not contain it.

Every releasable PR adds a human-readable `.changeset/<name>.md` with YAML frontmatter `"custom-skills": patch`, `minor` or `major`. README, LICENSE and docs-only changes are exempt. Workflow logic and scripts need a note. Release consumes all notes added or modified since the previous release, uses the highest bump, tags the exact validated main commit and publishes complete notes. Retries reuse an existing tag/release; no manual workflow rerun is implied. Repository releases and individual plugin versions are separate.

REPO_ADMIN_TOKEN (repository Administration write) is needed to apply main protection. OPENAI_API_KEY is needed for review. Configure credentials before activation; missing values fail visibly. The committed ruleset is a definition, not proof of active GitHub enforcement. See [publishing operations](docs/plugin-publishing.md) for the cross-repository App setup, activation order and recovery. No GitHub Environments or Azure services are introduced.
