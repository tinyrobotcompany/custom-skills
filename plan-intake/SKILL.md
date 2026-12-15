---
name: plan-intake
description: "Run steps S1 to S4 of a Switchboard plan: take the idea and target repository, scan the repository, ask every base question and then the follow-up questions, record every question and answer in the plan state through its writer script, plan-state.mjs,, and stop whenever Simon has to answer. Use when starting a plan from an idea, when continuing a plan that is in S1 to S4, or when the message is \"Simon replied in the Plan tab. Read the plan state file.\""
metadata:
  category: engineering-practice
  subdomain: planning
  owner: custom
---

# Plan Intake

Steps S1 to S4 of the standard planning workflow (Switchboard Plan PRD, SKL-01): intake, repository
scan, base questions and follow-up questions. The `plan` skill runs the whole workflow and hands these
steps to this one; this skill can also run on its own.

## Ground rules

- **The writer.** Every change to a plan goes through `node ../plan/scripts/plan-state.mjs`
  (relative to this skill's folder), written `plan-state` below. Every command takes
  `--plan <state>/plans/<plan-id>`, where `<state>` is `Switchboard__StateDirectory` or `~/.switchboard`.
  Run it without arguments to see its commands.
- **Never edit `plan.json`**, a reply file or a workflow copy yourself. If the writer refuses a
  command, read why, fix the cause and run it again. Never work around a refusal.
- **The workflow comes from the plan.** Read the steps and the base questions from the plan's recorded
  copy, `<state>/plans/_workflows/<name>-<version>.json` (`name` and `version` are in `plan.json`'s
  `workflow`). Never from memory, never from a list of your own, and never from a newer workflow file
  once the plan has started.
- **Where the plan stands.** Read `plan.json` before acting: continue at the first step that is not done
  or not applicable, and do nothing in a step while the plan waits for Simon there. The writer refuses
  a step whose earlier steps are not finished.
- **Only Simon answers.** Never answer, confirm, skip or postpone a question for him. A question offers
  likely answers, and he can always answer in his own words.

## Simon's replies

- **The notice line.** When the message is exactly `Simon replied in the Plan tab. Read the plan state file.`,
  run `plan-state replies` first, then read `plan.json` again and continue from there.
- **Typed in the terminal.** Record an answer with `plan-state answer <Q-NN|F-NN> --text "<his words>"`,
  a question left for later with `--status later`, and one that does not apply with
  `--status notApplicable --text "<his reason>"`. When he says the follow-up questions are done, run
  `plan-state followups-done`. If the writer says Plan tab replies are waiting, run `plan-state replies`
  first, then record the terminal answer. Both ways give the same result.

## S1: Intake

1. Take the idea in Simon's words and the target repository: its path and `owner/name`, or new. Choose a
   short plan id (lowercase letters, digits and dashes) and ask if unsure.
2. `plan-state start --idea "<idea>" --repo-path <path|-> --repo-name <owner/name|-> --new|--existing --agent claudeCode|codex --terminal <name|->`
3. Restate the idea in one paragraph. Take any correction, then `plan-state step S1 done --note "<the paragraph>"`.

## S2: Repository scan

- **New repository:** `plan-state step S2 notApplicable --reason "new repository" --by planner`.
- **Existing repository:** `plan-state step S2 working`, then read it (IDEA-02): the README, the PRD and
  other product documents, the ADRs, `AGENTS.md` and `CLAUDE.md`, and the open issues and labels
  (`gh issue list`, `gh label list`). Read only: change nothing in the repository. Note what exists,
  the conventions, and the base questions it already answers, then
  `plan-state step S2 done --note "<short scan notes>"`.

## S3: Base questions

1. `plan-state step S3 working`.
2. Ask every base question of the recorded copy, in its order: `plan-state ask Q-NN --option "<likely answer>" ...`,
   with two to four likely answers. Where S2 found the answer, add `--proposed "<answer> (<where it was found>)"`.
3. `plan-state wait answers --step S3`. Show the questions in the terminal by group, mark the proposed
   answers "from the repository: confirm or change", and stop.
4. Record his answers as above. The wait ends once no question is open. If he left some for later, ask
   them again with `plan-state wait answers --step S3`: S3 is done only when every base question is
   answered or not applicable. Then `plan-state step S3 done`.

## S4: Follow-up questions

1. `plan-state step S4 working`. Ask only after every base question is answered (WF-04).
2. Ask the questions this idea and the S3 answers raise: `plan-state ask F-NN --text "<question>" --option "<likely answer>" ...`.
   Add `--not-blocking` to a question that need not be settled before the PRD and the stack: it becomes a
   `type:decision` issue when the backlog is created (S9 and S10), since a new repository does not exist
   before S8 (IDEA-05).
3. `plan-state wait answers --step S4`, and stop. Record the answers; ask more if they raise more.
4. When Simon says the questions are done: `plan-state wait followUpsDone`, then his reply in the Plan
   tab (the notice line) or in the terminal (`plan-state followups-done`), then `plan-state step S4 done`.
5. Stop. S5 onwards are not part of this skill.

## Each time you stop

Say in two or three sentences where the plan stands and what it waits for. Give each new answer as a
dated decision, "Simon decided on YYYY-MM-DD: …", the date taken from its `answeredAt` (IDEA-04).

[A sample run of S1 to S4](references/sample-run.md) shows every command in order. A test runs it.
