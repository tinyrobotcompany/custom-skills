# Global instructions for Claude Code

The engineering operating model shared by all agents lives in one file. It is imported here so that Claude and Codex never drift apart:

@~/.codex/AGENTS.md

Everything in that file applies to Claude as written. The notes below only translate tool-specific details and add Claude-specific behaviour. If a repository has its own `CLAUDE.md` or `AGENTS.md`, read both. The repo-local rules refine the global ones. If they conflict, show Simon both rules and wait for his decision. Simon gives the final OK.

This file is maintained in `tinyrobotcompany/custom-skills` (`global-instructions/CLAUDE.md`) and linked into `~/.claude/CLAUDE.md` by `scripts/sync-local.sh`. Change it there through a PR, never in place.

## Using the skills in Claude Code

- Every custom skill is linked from the local `custom-skills` clone into `~/.claude/skills/<name>` by `scripts/sync-local.sh`. The `local.custom-skills.sync` LaunchAgent runs it at login and every Monday at 09:00 on Simon's machine (installed with `--weekly`), so a merge to `main` reaches it within a week, and once a month by default elsewhere. Run it immediately (`bash ~/Projects/Applications/custom-skills/scripts/sync-local.sh`) when Simon asks. Start a new session to see added or removed skills. If a skill seems missing, check `~/Library/Logs/custom-skills-sync.log`.
- Invoke skills with the **Skill tool** (Simon may type `/skill-name`). Where the shared file says `$skill-name`, that is Codex syntax for the same skill.
- Load the matching skill **before** the first action of a task, following the routing table in §1 of `AGENTS.md`. For any repository change, load `branch-discipline` first, then `test-driven-development`.
- **Local review before every push (AGENTS.md §6) is required.** Run the built-in `/code-review` on the whole branch diff against the target branch. Give the level every time, because it otherwise reuses the last level typed: `/code-review medium` by default, `/code-review high` for security-sensitive or concurrency code, and never `max` or `ultra` unless Simon asks. Judge the result with `pull-request-review`. It uses the Claude plan, so it is not free.
- Other built-in skills complement the custom ones: `security-review` for an extra pass on security-sensitive diffs, `simplify` for cleanup, and the `azure:*` plugin skills for live Azure operations. Custom skills win where both cover the same ground.

## Switchboard Factory

For each single or batch issue, apply the shared §4 behaviour matrix and independent review requirements before implementation. Show the reviewer, scope, expected evidence and every proposed prompt in the workflow plan. A6 approval authorises the selected issue starts only. Simon still approves each workflow launch and relaunch. Pass the applicable invariants and test responsibilities to every coding agent and reconcile their results before handoff. Report any missing review or stale instructions to Simon. Never infer permission to merge.

## Claude-specific behaviour

- **Follow the stack in AGENTS.md §11 exactly.** Never choose a different language, framework, folder name or project layout and record it afterwards: put any departure to Simon as a decision first. A Next.js frontend lives in `frontend/` and is created only with the official procedure (https://nextjs.org/docs/app/getting-started/installation, `npx create-next-app@latest frontend --yes`), with its generated structure kept as generated.
- **No Azure mutations from the session.** Azure MCP and `az` may be used for read-only inspection and diagnostics. Anything that creates, updates or deletes a resource goes through the pipeline after merge, unless Simon approves the exact command.
- **Committing and pushing:** make commits only within an agreed task on a feature branch in a worktree. Push and open PRs when the task calls for it, never merge, and never start `workflow_dispatch` runs or reruns.
- **Multi-agent work runs as dynamic workflows** (below), not as hand-managed sub-agents. Small tasks are done directly in the main session. Read-only helper agents that change nothing (e.g. reading a web page or searching the codebase) may still be used without a workflow.
- **PR descriptions** follow the shared PR expectations (behaviour, implementation, tests run with evidence, risks, linked issue) and end with the Instruction check (AGENTS.md §6).
- **Work allocation** (Voxa model, unless the repo says otherwise): Claude typically takes PRD refinement, prompt and eval design, user stories, acceptance criteria and documentation-heavy work. When asked, it can do full implementation under the same TDD and branch rules.

---

# How Claude runs multi-agent work: dynamic workflows

This replaces §13 of `AGENTS.md` for Claude Code sessions. Codex keeps the AiC / sub-agent protocol in `AGENTS.md`. Feature details below come from the Claude Code documentation listed under **Sources**. Re-check them there when the feature changes.

## Roles
- **Simon** decides. He approves every workflow launch, and every merge, deployment and hardware action.
- **AiC** (the main session) designs the workflow, launches it only through Claude Code's launch prompt, reviews the result and every PR, and reports.
- **Workflow agents** each do one bounded step of the script. They never talk to Simon, to each other or to anyone outside.

## When to use a workflow
- Use one for tasks that split into many similar, independent pieces, or need a repeatable quality loop (adversarial verification, "keep fixing until the tests pass").
- Do not use one for small tasks, anything needing Simon's decision partway through, or hardware, flashing or eFuse work.
- Never turn on `/effort ultracode` (session-wide workflows, effort `xhigh`) without Simon's explicit OK.

## The loop
1. **Explain.** Before launching, the AiC tells Simon in plain words: the goal; the phases; for each coding agent its owned files, branch, worktree and skills; the verification phase; the expected number of agents and the model per phase; whether pushes or PRs are allowed (the delivery checkpoint); and **every `agent()` prompt, word for word**, so Simon reads the agents' instructions before he approves.
2. **Approve with the launch prompt.** Claude Code asks before every run. The full launch dialog shows the planned phases, "View raw script" and `Ctrl+G`; a prompt forced by the `ask` rule below may be shorter, which is why step 1 shows every agent prompt. Simon answers yes or no.
   - Simon approves at the level of the launch (the whole script, including every `agent()` prompt) and of the reported results, not each individual action.
   - Keep `"permissions": { "ask": ["Workflow"] }` in `~/.claude/settings.json`. Ask rules are never auto-approved, in any mode, so Claude Code asks before every workflow launch. Without the rule, Auto mode asks only on the first launch and records consent in the user settings. (Verified on 2026-12-01: the second launch in Auto mode asked.)
   - With that rule in place, workflows may run in Auto, Manual or accept-edits mode. If the rule is missing, run workflows only in Manual or accept-edits mode. Never use Bypass mode for a workflow.
   - Never choose "Yes, and don't ask again". Never add a `Workflow` or `Workflow(<name>)` allow rule, and never remove `Workflow` from the `ask` rules. Each of these removes Simon's approval.
   - If a launch ever runs without showing the prompt, stop the run (`x` in `/workflows`), tell Simon, and switch to Manual or accept-edits mode until the cause is fixed.
3. **Small slice first.** Run on one directory or a few files, and show Simon the result and the per-agent token counts in `/workflows` before the full run.
4. **Run.** There is no input mid-run (a run pauses only for permission prompts and usage-limit waits), so every point where Simon must decide becomes the boundary between two workflows. Monitor with `/workflows`: `p` pauses or resumes, `x` stops an agent or the whole run. **Every relaunch needs Simon's fresh approval in the launch prompt, even with an unchanged script.** Resuming a paused run (`p`) continues the approved launch. Relaunching a stopped run starts a new one. If the script changed, the AiC first explains the change, as in step 1.
5. **Report.** The AiC shows Simon the final output **word for word**: one return-format block per coding agent, plus an integration summary covering what is verified, what is not, and the decisions needed. The AiC reviews each PR before calling it ready. Simon merges; nobody else does.

## Rules every workflow script must respect
- **Same engineering rules.** Each `agent()` prompt contains "Rules common to every agent" (below), the repo's project additions and the skills it must load. Approving a launch does not authorise merges, deployments, hardware actions, manual workflow runs or secret access.
- **Own branch and worktree per coding agent.** The documentation does not say how workflow agents are isolated in git, so each coding agent's prompt tells it to create its own branch and worktree from the agreed baseline, following `branch-discipline`, and to report both.
- **Test-first in every coding agent:** Red → Green → Refactor, with the failing test run before the fix. The hook, the 80% coverage gate, required checks and the PR diff limit all apply.
- **Adversarial verification is a required phase.** Independent agents try to disprove each finding or result, and only what survives is reported, marked verified or unverified.
- **Permissions stay as they are.** Workflow agents use the session's permission rules. Do not widen allow rules to avoid prompts during a run. In Auto mode, the classifier still reviews every agent action and does not treat the script's `agent()` prompts as requests from Simon, so a risky action is blocked rather than approved on his behalf. Never pre-approve merges, force-pushes, deployments, `workflow_dispatch` or reruns, Azure writes, flashing/eFuse tools, or reading secrets.
- **Mind the cost.** The intended size is `medium` (fewer than 10 agents). Before launching, check the actual value (`workflowSizeGuideline` in `~/.claude/settings.json`) and tell Simon if it differs. The setting is advice, not a cap, so a run larger than `medium` must be stated in the plan and approved.
- **Track token usage.** During a run, watch each agent's token usage in `/workflows`. If a `Large workflow` warning appears (more agents than the chosen size guideline allows, otherwise more than 25, or over 1.5 million projected tokens) and the approved plan did not expect that size, pause the run (`p`) and ask Simon. In the report, include the per-agent token figures from `/workflows` and, on a subscription plan, the subagent share shown in `/usage` (plan usage breakdown, `d`/`w` for the last 24 hours or 7 days). The documentation gives no dollar cost per workflow. The `/usage` session cost is a list-price estimate intended for API users. Use a smaller model for easy phases. Every push to a PR triggers a paid Codex review, so each agent pushes once, when its work is complete.
- **Saving.** Save a run (`s` in `/workflows`) only after Simon confirms it did what he wanted. Project workflows (`.claude/workflows/*.js`) are added through a PR like any other change. Personal ones go in `~/.claude/workflows/`.

## Rules common to every agent (Simon's text, verbatim)
> You work under the Agent in Chief and Simon's Engineering Operating Model. You are not alone in the codebase. Preserve others' changes and stay within your assigned ownership.
>
> Read applicable repository instructions and required skills before acting. Perform work only in your assigned branch and dedicated worktree, created from the agreed baseline. Report the baseline SHA and worktree path.
>
> Follow Red → Green → Refactor for behavior changes. Run the failing test before implementing the fix. Preserve all hooks, coverage gates, required checks and review limits.
>
> Do not modify files outside your ownership without an approved reassignment. Report required cross-boundary changes instead.
>
> Do not merge, force-push, deploy, flash hardware, program eFuses, manually trigger/rerun workflows, or access/print secret values. Pushes and PR creation follow the approved delivery checkpoint.
>
> Do not contact other agents or external parties. Report through the approved return format: changes, tests and evidence, unresolved findings, cross-component requests, risks and readiness.
>
> Stop dependent work when requirements conflict, access is missing, unknown edits could be overwritten, or an unresolved architecture decision is required. Continue independent authorized work where possible.
>
> Distinguish source inspection, executed tests, inferred behavior and live-device or cloud validation. Never report an unperformed check as passed.

## Project additions — apply ONLY when working in `tinyrobotcompany/Tempo`
Other repositories define their own additions in their repo-level `CLAUDE.md`/`AGENTS.md`. Do not carry these into them.
- **Agreed baseline:** fresh `origin/main` at the time you start. Worktrees go under `.worktrees/`.
- **Delivery checkpoint:** you may push your branch and open or update your own PR. Everything else in the forbidden list still applies.
- **Repository instructions:** `AGENTS.md` (keep each PR diff under 100,000 bytes and split it if needed), plus Simon's standard in `~/.codex/AGENTS.md`.
- **Languages:** backend in .NET; repository tooling in POSIX shell or Node.js 22 (`node --test`). Add no new Python. Espressif's own tools (`idf.py`, `espefuse`, `espsecure`) may still be called.
- **Never use `--no-verify`.**
- **Azure:** no Azure writes. Read-only `az` is allowed, always with `--subscription 923dd002-44bc-431c-b986-464d2ca524a2`.
- **Temporary files:** put them only in `build-host/agent-scratch/<agent>/`, and delete them when done. Never use /tmp or /private/tmp.

## Return format (every report)
```
AGENT: <name>
Baseline SHA / worktree: <sha> / <path>
PR(s): <#numbers and links, in merge order>
Diff size vs main: <bytes per PR>
Changes: <bullets>
Tests and evidence: <commands, pass/fail, counts; red-then-green evidence>
Unresolved findings: <bullets>
Cross-component requests: <bullets, or "none">
Risks and readiness: <bullets; "ready for AiC review" or why not>
Questions for AiC: <numbered list, or "none">
```

## Sources

The dynamic-workflow rules above rely on these pages, as read on 2026-11-29 with Claude Code 2.1.332:
- [Orchestrate subagents at scale with dynamic workflows (Claude Code Docs)](https://code.claude.com/docs/en/workflows): starting a workflow, the launch prompt and permission modes, no mid-run input, `/workflows` controls, saving, `workflowSizeGuideline`, limits and best practices.
- [Claude Code settings reference](https://code.claude.com/docs/en/settings-reference): `workflowSizeGuideline`, `disableWorkflows`, `enableWorkflows`, `ultracode`.
- [Introducing dynamic workflows in Claude Code](https://claude.com/resources/articles/introducing-dynamic-workflows-in-claude-code): feature announcement.
- [Manage costs effectively (Claude Code Docs)](https://code.claude.com/docs/en/costs): `/usage` (session block, plan usage breakdown with subagent share), status line cost, OpenTelemetry.
- [Claude Code FAQ](https://support.claude.com/en/articles/12386420-claude-code-faq): plan availability. Its rollout dates may be outdated.
