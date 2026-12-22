---
name: plan-stack
description: "Record the nine-layer Switchboard stack review through plan-state.mjs, wait for A1 in the Plan tab and revise on request. Use when the plan skill reaches S5, or when the message is \"Simon replied in the Plan tab. Read the plan state file.\" while the plan is in S5."
metadata:
  category: engineering-practice
  subdomain: planning
---

# Plan Stack

S5 stack review and A1 approval (TCH-01 to TCH-07, `docs/rules/PS-plan-stack.md`).

## Ground rules

- **The writer.** Every change to a plan goes through `node <skills>/plan/scripts/plan-state.mjs`, written `plan-state`
  below, where `<skills>` is the folder the skills are installed in (the parent of this skill's folder). Always run it
  by that absolute path, from any folder: it is the command Switchboard allows the planner to run (ADR 0002). Every
  command takes `--plan <state>/plans/<plan-id>`, where `<state>` is `Switchboard__StateDirectory` or `~/.switchboard`.
- **Never edit `plan.json`**, a reply file or a workflow copy yourself, and never write `stack-review.json` yourself:
  `plan-state review --file <draft>` checks the review and saves it. If the writer refuses, read why, fix the draft and
  run it again. Never work around a refusal.
- **The workflow comes from the plan.** Read the steps from the plan's recorded copy,
  `<state>/plans/_workflows/<name>-<version>.json`, never from memory.
- **Only Simon approves, and only in the Plan tab** (Simon, 2026-12-17). Never ask him to approve in the terminal, and
  never mark S5 done or skip it yourself: his approval in the Plan tab does that.

## S5: the stack review

1. Read `plan.json`. Continue only if S4 is done; if S5 waits for Simon's approval, do nothing until he replies.
   `plan-state step S5 working` if S5 has not started.
2. **The standard (TCH-01).** Read the "Preferred technology stack" section, §11, of `~/.codex/AGENTS.md` (which
   `~/.claude/CLAUDE.md` imports): from its heading to the next heading at the same level. Record in `standard` the
   `file`, the `section` heading, `readAt` (now) and the `sha256` of exactly that section's text
   (`shasum -a 256`), so the review shows which version of the standard it started from.
3. **The nine layers (TCH-02 to TCH-05),** in the contract's order: `language-runtime`, `backend`, `frontend-mobile`,
   `data-storage`, `hosting-iac`, `ci-cd`, `testing`, `identity-security`, `ai-agents`. For each, from the S3 and S4
   answers (name them in `basedOn`; only answered or not applicable ones):
   - `keep` when the standard fits as it stands (no `choice`, no `adr`); `change` for any departure, a narrower choice
     included, naming its `choice` and the `adr` to write in S7; `notApplicable` when the idea has no such layer (no
     `choice`).
   - Its `reason`, and for `keep` or `change` at least one of its `alternatives`, each with `for` and `against`.
4. **Facts checked to be current (TCH-04).** For every `keep` or `change` layer, check at least one fact that decides
   it (a version, a price, a support date, a deprecation) on the web today, and record it in `facts` with its `layer`,
   the `fact`, its `source` (an `https` URL whose shown host is the host it opens) and `checkedAt` (today in UTC,
   `YYYY-MM-DD`). Never a fact from memory.
5. **Changes to the standard (TCH-06).** If a layer shows the standard itself should change for every project, add it
   to `standardChanges` with its `layer` and the `proposal`.
6. Write the review as JSON to a draft file outside the plan folder, `<state>/drafts/<plan-id>-stack-review.json`,
   following Switchboard's `docs/contracts/stack-review.md`, then `plan-state review --file <that draft>`. Fix and run
   again until it is recorded.
7. `plan-state wait approval A1 --step S5`, then tell Simon in one line:
   "The stack review waits for A1: review it in the Plan tab." Stop.

## Simon's reply

On the notice line `Simon replied in the Plan tab. Read the plan state file.`, immediately run `plan-state replies` before drafting or revising anything, then read
`plan.json` again:

- **Approved** (S5 is done): report the writer’s one-line summary once and continue with `plan-prd` for S6.
- **A request for changes** (the wait has ended, S5 is working): give the writer’s one-line update before revising. Then read his text and every comment since the review
  was recorded (a row's comment starts "On <row id>:"; the whole comment is in `replies/done/`). Then:
  on a request for changes, revise the draft, record it again with `plan-state review --file` and wait for A1 again; stop.
- **Comments only** (the plan still waits for A1): leave the review as it is; never record it again on comments alone
  (PS3). Answer nothing in the terminal: Simon decides in the Plan tab.

## Each time you stop

Say in two or three sentences where the plan stands and what it waits for.

## Writing a change row

For every changed layer, including a revised review, keep the baseline in `standard`. Put only
the proposed choice in `choice`, in one plain sentence. It must differ from the standard.
Begin `reason` with what changes for the reader, then explain why and when to switch back.
Use question IDs only in `basedOn`. Give the decision title in `adr` without an ADR prefix.
For every alternative, give one short sentence in `for` and one in `against`.

Example for an offline game. Use the actual standard and answers for the current plan.

```json
{
  "id": "backend",
  "label": "Backend",
  "standard": "Azure Functions",
  "proposal": "change",
  "choice": "Run an ASP.NET Core API locally.",
  "reason": "Instead of Azure Functions, the game runs its backend on your Mac because it must work offline. Switch back to Azure Functions when online play launches.",
  "basedOn": ["Q-13"],
  "adr": "Run the game backend locally for offline play",
  "alternatives": [{
    "name": "Azure Functions",
    "for": "The hosted service can support online players.",
    "against": "The game would need a connection to reach it."
  }]
}
```
