---
name: plan
description: "Run Switchboard's planning workflow for an idea, in order, from the plan's recorded workflow copy: hand each step to the skill for it, keep the plan state current through its writer script, plan-state.mjs, and stop whenever the plan waits for Simon or reaches an approval point. This version covers S1 to S4 through plan-intake and S5 through plan-stack and S6 through plan-prd and S7 through architecture-decision-records and S8 through plan-repo-setup and plan-agent-instructions and S9 to S10 through plan-backlog. Use when Simon asks to plan a project, to continue a plan, or when the message is \"Simon replied in the Plan tab. Read the plan state file.\""
metadata:
  category: engineering-practice
  subdomain: planning
  owner: custom
---

# Plan

Runs the standard planning workflow (Switchboard Plan PRD, SKL-09) in order and stops at each approval
point. The workflow, its steps, approval points and base questions are defined once in this folder's
`workflow.json`; see [README.md](README.md).

**This version covers S1 to S10.** Never start S9 automatically after A4. Stop after A5.

## Rules

- **The writer.** Every change to a plan goes through `node <skills>/plan/scripts/plan-state.mjs`,
  written `plan-state` below, where `<skills>` is the folder the skills are installed in (the parent
  of this skill's folder). Always run it by that absolute path, from any folder: it is the command
  Switchboard allows (ADR 0002). Every command takes `--plan <state>/plans/<plan-id>`, where `<state>`
  is `Switchboard__StateDirectory` or `~/.switchboard`. **Never edit `plan.json`**, a reply file or a
  workflow copy yourself, and never work around a refusal.
- **In order (WF-02).** Find where the plan stands in `plan.json`. Continue at the first step that is not
  done or not applicable, after checking that every earlier step is. A step is marked not applicable
  only with a recorded reason and who decided it (`plan-state step <S#> notApplicable --reason "..." --by simon|planner`).
  The planner decides it for one step only: S2 for a new repository, as `plan-intake` describes. S1, S3
  and S4 are never skipped. Never skip a step with an approval, even with `--by simon`. Only the Plan tab
  can decide that and it has no skip control yet. Other later steps need Simon’s decision (`--by simon`).
- **The plan's own workflow (SKL-10).** Read the steps from the plan's recorded copy,
  `<state>/plans/_workflows/<name>-<version>.json`, not from this folder's `workflow.json`, which may be
  newer. A plan keeps the version it started with.
- **Approval points (WF-05).** Never pass A1 to A7 without Simon's explicit approval of what is shown.
  An approval given in advance ("approve whatever you pick") is not one.
- **Simon answers in the Plan tab (Simon, 2026-12-16).** Never ask him to answer questions in the terminal, and
  never list them there: say how many wait, which questions the repository already answers, and "Answer them in the
  Plan tab, one at a time." A plan started by hand is the one exception, in S1 only: before the plan exists there is
  no Plan tab, so take its idea, repository and plan id there.
  The Plan tab rule wins over an older recorded copy: where a plan's recorded copy (workflow version 1) says to show an
  answer and ask Simon to confirm it, offer that answer first in the Plan tab instead.
- **Stop when the plan waits for Simon,** and say what it waits for.

## Running it

1. **A new plan:** follow `plan-intake` from S1. When Switchboard started this session from the Plan
   tab, its first message names only the plan folder, and `plan-intake` starts the plan from the
   `start.json` Switchboard wrote there (`plan-state start --from`). **An existing plan:** read its `plan.json`, say in one or
   two sentences where it stands, and continue.
2. **Simon's replies.** On the notice line `Simon replied in the Plan tab. Read the plan state file.`, run
   `plan-state replies` first. If he types a reply in the terminal anyway, record it with `plan-state answer`,
   `plan-state followups-done` or `plan-state more-follow-ups` as `plan-intake` describes, but never ask for one there.
3. **S1 to S4:** load and follow the `plan-intake` skill.
4. **S5 and its approval A1:** load and follow the `plan-stack` skill.
5. **S6 and its approval A2:** after A1, load and follow `plan-prd`. After approval continue to S7.
6. **S7 and its approval A3:** on A2 approval or resuming an approved PRD, follow
   [the decisions procedure](references/decisions.md) with `architecture-decision-records`.
   Use the same procedure for pending A3 and revisions. Stop on A3 approval until Simon asks to continue.

7. **S8 and its approval A4:** on continuing after A3, follow `plan-repo-setup` and
   `plan-agent-instructions`. Only Simon’s verified GitHub merge closes A4. Stop after S8.
8. **S9 and A5:** when Simon asks to continue after A4, follow `plan-backlog` for drafting, comments and revisions. Stop after approval. Never start S10 automatically.
9. **S10:** only on Simon’s request to publish after A5, follow `plan-backlog` for publication and board verification. Stop before S11.
