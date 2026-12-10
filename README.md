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
   bash scripts/install-local-sync.sh              # first sync, plus the monthly LaunchAgent
   bash scripts/install-local-sync.sh --weekly     # maintainers: at login and every Monday at 09:00
   bash scripts/install-local-sync.sh --on-merge   # sync within 15 minutes of each merge
   ```
   The `local.custom-skills.sync` LaunchAgent runs the sync on one of three schedules. Re-running the installer switches between them.
   - **Monthly** (default, for users of the catalog): day 1, 09:00; a missed run happens on next wake. Failed fetches are retried as described below.
   - **Weekly** (`--weekly`, Simon's Macs): at login and every Monday at 09:00; a missed run happens on next wake. A merge to `main` reaches this Mac within a week, and a plugin version published after a run follows at the next one. Failed fetches are retried as described below.
   - **On merge** (`--on-merge`): at login and every 15 minutes, so a merge to `main` (skills, `AGENTS.md`, `CLAUDE.md`) reaches this Mac within 15 minutes. Each run is one `git fetch`; it logs nothing when `main` has not moved. An offline fetch is logged and retried by the next run; it fails the sync and notifies only once no fetch has succeeded for 24 hours, and then at most once a day until a fetch succeeds.

   Sync manually at any time: `bash scripts/sync-local.sh`. Each sync:
   - fast-forwards the clone to `origin/main`, but only while it is on `main`;
   - makes `~/.codex/skills` a real directory and links each skill into it, as for Claude. Codex never sees the clone root, so nothing else inside the clone, such as worktrees under `.worktrees/`, is loaded as a skill. An older install where `~/.codex/skills` linked to the whole clone is migrated: the link is replaced and Codex's own `.system` skills are moved from the clone into `~/.codex/skills/.system`. If creating the folder fails, the old link is put back. A link to any other folder is replaced only if that folder is missing or confirmed empty; if it holds anything or cannot be read, the link is left untouched, Codex skills are not linked, and the sync fails with an error naming the folder. Unmanaged entries are kept, and a real directory with a repo skill's name is reported as a conflict;
   - links `~/.codex/AGENTS.md` and `~/.claude/CLAUDE.md` to `global-instructions/`, backing up an existing regular file first;
   - links each skill into `~/.claude/skills/`, and prunes links to removed skills in both folders. A real directory with the same name as a repo skill is never moved or replaced; it is reported as a conflict;
   - keeps each plugin from `plugins/*/plugin.json` that is **already installed** in Codex or Claude at the version `main` declares. Codex installs come from the `tinyrobotcompany/plugins` marketplace (`tinyrobot-plugins`), which the sync adds and refreshes; an install from any other (retired) marketplace is replaced only once `tinyrobot-plugins` offers the version `main` declares (never by an older copy), then removed. Claude installs are refreshed from their own marketplace with `claude plugin update`; restart Claude Code to load the new version. A plugin that is not installed is never installed. The plugin version reaches the marketplace only when the publisher's PR in `plugins` merges, a little after `main` moves here, so until then each run retries quietly. Reading an installed plugin's version needs `jq`: `/usr/bin/jq` ships with macOS 15 and later, and older systems need `brew install jq`. A machine with no plugin installed needs neither `jq` nor the `codex`/`claude` commands; a plugin found in `~/.codex/config.toml` while `codex` is not on the sync's PATH is an error. A Codex or Claude command that fails or prints output the sync cannot read is an error (non-zero exit and notification), never taken as "not installed" or "still waiting". With `jq`, Claude's whole plugin list is checked on every run, so unreadable output is an error even when it names no plugin.

   Failed fetches are retried up to three attempts, with 30 seconds between attempts. Git terminal prompts are disabled so unattended runs do not wait for terminal input. Merge conflicts and link errors are not retried. If Codex directory migration fails, Codex linking and pruning stop for that run while Claude sync continues. Correct the reported filesystem error, then rerun sync. If moving `.system` failed after the old link was removed, move the retained clone `.system` directory into the real Codex skills directory before rerunning sync. After a failed sync, the script requests a macOS notification; delivery depends on macOS notification settings and Focus mode. If the notification command fails, a warning is logged and the sync still exits non-zero. Fetch retries apply to weekly, monthly and manual runs; on-merge runs make one attempt each.

   The sync exits non-zero and logs an `ERROR` line if any step fails, including a link that could not be created. The LaunchAgent log is at `~/Library/Logs/custom-skills-sync.log`.
3. Start your assistant runtime and use skills from this catalog.

Do not edit files on the clone's `main` checkout directly. Make changes on a branch in a worktree under `.worktrees/` inside the clone (`git worktree add .worktrees/<branch-leaf> <branch>`), then open a PR. `.worktrees/` is gitignored. Never create worktrees outside the clone.

## Keeping each user's installation up to date

Each user runs Quick Start on their own Mac, from their own clone of this repository. Keep that clone on `main`, with `origin` pointing to `https://github.com/tinyrobotcompany/custom-skills.git`, and keep it free of local edits. Git must be able to fetch without an interactive login. A fork follows its own origin unless the user deliberately configures otherwise.

The default folders are **`~/.codex` and `~/.claude`**, including the leading dots. The installer creates links to the clone, so a successful sync updates the skills available to both assistants. It also installs this repository's global engineering instructions; review them before installing. Existing instruction files are backed up as described above; a real directory with a repo skill's name in `~/.codex/skills` or `~/.claude/skills` is reported and needs manual resolution.

Updates merged on GitHub arrive on each Mac at its next scheduled sync: within a week with `--weekly`, within 15 minutes with `--on-merge`, otherwise at the next monthly run. To get an update now, run from that user's clone:

```bash
bash scripts/sync-local.sh
readlink "$HOME/.codex/skills/ethical-hacking"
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
- Codex keeps its own built-in skills in `~/.codex/skills/.system`, outside this clone. A `.system/` folder left in the clone by an older install is moved there by the sync, and is ignored by git.

## Security and Compliance Plugin

Package just the ethical-hacking, GDPR and EU AI Act skills for Claude Code and Codex:

```sh
node scripts/build-security-plugin.mjs
```

This produces a self-contained plugin and local marketplace under ignored `.artifacts/`, preserving the existing skills as the source of truth. See [build, installation and validation instructions](plugins/security-and-compliance/README.md). The build does not install plugins or change assistant settings.

Package tests: `node --test --experimental-test-coverage --test-coverage-lines=80 --test-coverage-include=scripts/build-security-plugin.mjs scripts/tests/build-security-plugin.test.mjs`.

On approved merges to main, the publishing workflow waits for CI and security, then opens a generated update PR in [tinyrobotcompany/plugins](https://github.com/tinyrobotcompany/plugins) and enables GitHub auto-merge on it, so it merges itself once every required check in plugins passes. A failing check leaves it open for a human. The plugins repository must allow auto-merge. Activation requires the credentials and merge order in [publishing operations](docs/plugin-publishing.md).

## Grouped plugins

The same builder, publisher, provenance and host manifests support these additional bundles. Source metadata is prepared here; availability requires the generated publication PRs to merge in the marketplace.

| Plugin | Declared version and scope | Instructions |
| --- | --- | --- |
| Azure Architecture and Assurance | 0.2.0: all seven Azure architecture, networking, security and assurance skills | [Build and install](plugins/azure-architecture-and-assurance/README.md) |
| Software Architecture | 0.1.1: all eight architecture skills, with owner defaults explicitly scoped | [Build and install](plugins/software-architecture/README.md) |
| Engineering Delivery | 0.2.0: all eight delivery skills, including clean-code and TDD | [Build and install](plugins/engineering-delivery/README.md) |
| Agent Development and MCP | 0.1.1: Microsoft Agent Framework (.NET), its MCP integration and MCP servers | [Build and install](plugins/agent-development-and-mcp/README.md) |

Build any bundle with `node scripts/build-security-plugin.mjs <plugin-name>`; omitting the name preserves the existing Security and Compliance command. All skill files are copied unchanged. UI/UX remains standalone. Existing AGENTS.md routing and CLAUDE.md's import continue to cover the same skills; packaging does not replace those instructions.

The publisher preflights every package, measures each complete Git diff, then publishes one PR at a time and waits for auto-merge before reading the next destination baseline. It refuses diffs above 110,000 characters, leaving room below the 120,000-character review limit. Azure and Engineering Delivery therefore use two normal source releases. All required checks remain enforced. The sync script already discovers every `plugins/*/plugin.json` and updates only plugins that are installed.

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
- `.worktrees/`: not tracked. Branch worktrees live here, inside the clone.

## Contributing and Authoring

Contributions are welcome. If you want to add a new skill or improve an existing one:

1. Fork this repository (or create a branch if you already have write access).
2. Make your changes in the relevant skill folder.
3. Keep the main instructions in `SKILL.md`.
4. Add or update `references/` content for non-obvious or source-backed guidance.
5. Keep helper scripts scoped and repeatable.
6. Update `CATALOG.md` if you add, remove, or repurpose a skill.
7. Add a row for every new skill to the §1 routing table in `global-instructions/AGENTS.md`, and remove the row of a deleted skill. `scripts/test.sh` (run by the pre-commit hook and by CI) fails while any skill folder is missing from the table or the table names a skill that does not exist.
8. Validate your change in local runs for the assistants you support (Codex, Claude, and/or GitHub Copilot).
9. Open a pull request that includes:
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

## Delivery controls (prerequisite for PR #21)

Run `sh scripts/setup-hooks.sh` once per clone. The staged-snapshot hook and CI both run `sh scripts/test.sh`: offline repository and usage-report tests with an 80% line-coverage floor, plus shell tests. Node.js 22 is required. CI runs on `ubuntu-latest`, where GitHub reliably assigns runners; the LaunchAgent plist tests use the portable `scripts/tests/plist-tool.mjs`, and on a Mac the hook also checks them with Apple's `plutil -lint`. An unstaged correction cannot mask a broken staged file.

| Workflow | Trigger | Checks / effect |
|---|---|---|
| CI | Main/feature pushes and PRs to main | Branch Validation on branch pushes; CI Required on PR/main, shared tests and changeset gate |
| PR checks | PR target events | Branch Name; PR Title (Conventional Commits) |
| Security audit | PRs, main, schedule | Security Scan; CodeQL; Security Audit Required (plus code-scanning summary) |
| Codex PR review | PR target opened/reopened/synchronize/ready | Codex Review; trusted base scripts only |
| Ensure Required Checks | Main changes to protection files | Apply strict five-check ruleset |
| Release | Successful main CI completion | Wait for CI/security and release the exact current main commit |

Typical PRs show eight checks. Exactly five are required: Branch Name, PR Title (Conventional Commits), CI Required, Security Audit Required and Codex Review. `.github/required-checks.json` defines strict main protection with no bypass. The applier refuses drift from the approved specification; committed configuration alone does not establish live enforcement.

Security scans run `sh scripts/security.sh`: checksum-pinned Gitleaks, action-pin/permission validation and dependency audits when manifests exist. CodeQL fails on high-severity results. PR security and changeset policy use trusted base scripts; the bootstrap fallback requires human review while main lacks those scripts.

Every releasable PR adds `.changeset/<name>.md` with frontmatter `"custom-skills": patch|minor|major` and human-readable notes; README/docs-only changes are exempt. Release groups every pending note by bump and preserves complete notes on retries. Both runners wait up to 25 minutes for exact-commit CI/security success, within 35-minute jobs. Tag and release writes recheck source main immediately before mutation; separate GitHub API calls cannot make this check atomic with the mutation.

Secrets: OPENAI_API_KEY powers the single Codex review; REPO_ADMIN_TOKEN (repository Administration write) applies main protection. GitHub-provided GITHUB_TOKEN handles validation/release. Missing credentials fail visibly. CODEX_REVIEW_MODEL optionally overrides the review model. Inspect the failed named step, fix the cause offline and push a real change; manual workflow reruns still require owner permission.

This prerequisite extracts delivery controls and their tests from PR #21 to keep both diffs below the review limit. Plugin packaging and cross-repository publication remain in #21 and are not activated here.

Metadata checks use the unprivileged `pull_request` event so the bootstrap PR can emit both required checks. They check out the base SHA and use its policy script; only while that file is absent do they fetch the PR policy, emit a human-review warning and run with read-only permissions and no secrets.

Release creation sends the validated commit SHA as `target_commitish` to the [GitHub release API](https://docs.github.com/en/rest/releases/releases#create-a-release), which creates a missing tag. The runner does not create a tag in a separate request; existing tags must still identify the validated commit.

Every Codex finding, including Medium and Low, now fails the review check. The matching marketplace gate must be merged before this corrective source release. Published versions remain unchanged until the generated correction PRs pass all checks and have no findings.
