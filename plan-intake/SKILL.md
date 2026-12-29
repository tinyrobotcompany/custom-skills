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

- **The writer.** Every change to a plan goes through `node <skills>/plan/scripts/plan-state.mjs`,
  written `plan-state` below, where `<skills>` is the folder the skills are installed in (the parent
  of this skill's folder, such as `~/.claude/skills` or `~/.codex/skills`). Always run it by that
  absolute path, from any folder: it is the command Switchboard allows the planner to run (ADR 0002).
  Every command takes `--plan <state>/plans/<plan-id>`, where `<state>` is
  `Switchboard__StateDirectory` or `~/.switchboard`. Run it without arguments to see its commands.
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
  Relay the writer’s one-line summary once, with the accepted count and next action. Give the actual number
  if you have already chosen the follow-ups. Never ask for replies in the terminal.
- **Typed in the terminal anyway.** Simon answers in the Plan tab; never ask him to type here. A plan started by hand
  is the one exception, in S1 only: before the plan exists there is no Plan tab, so take its idea, repository and plan id
  here. The Plan tab rule wins over an older recorded copy: where a plan's recorded copy (workflow version 1) says to
  show an answer and ask Simon to confirm it, offer that answer first in the Plan tab instead. If he does, record an answer with `plan-state answer <Q-NN|F-NN> --text "<his words>"`,
  a question left for later with `--status later`, and one that does not apply with
  `--status notApplicable --text "<his reason>"`. When he says the follow-up questions are done, run
  `plan-state followups-done`; when he gives another question instead, run
  `plan-state more-follow-ups --text "<his question>"`. If the writer says Plan tab replies are waiting, run `plan-state replies`
  first, then record the terminal answer. Both ways give the same result.

## S1: Intake

1. **When Switchboard started this session** from the Plan tab, its first message names only the plan
   folder. Switchboard has written the idea, the repository, the agent and the terminal to `start.json`
   in it, so the idea never passes through a command line: run
   `plan-state start --from <plan folder>/start.json --plan <plan folder>`, then read the idea from
   `plan.json`. Never retype the idea or put it on a command line.
   **When the plan is started by hand,** take the idea in Simon's words and the target repository (its
   path and `owner/name`, or new), and choose a short plan id (lowercase letters, digits and dashes);
   ask if unsure. The terminal is the tmux session this runs in (`tmux display-message -p '#S'` when
   `$TMUX` is set, otherwise `-`). Then
   `plan-state start --idea "<idea>" --repo-path <path|-> --repo-name <owner/name|-> --new|--existing --agent claudeCode|codex --terminal <name|->`.
2. A new repository's `--repo-path` is the folder it is created in, when known, otherwise `-`.
3. Restate the idea in one paragraph and record it: `plan-state step S1 done --note "<the paragraph>"`. Do not stop
   for a correction: Simon corrects the idea through his answers in the Plan tab.

## S2: Repository scan

- **New repository:** `plan-state step S2 notApplicable --reason "new repository" --by planner`.
- **Existing repository:** `plan-state step S2 working`, then read it (IDEA-02): the README, the PRD and
  other product documents, the ADRs, `AGENTS.md` and `CLAUDE.md`, and the open issues and labels
  (`gh issue list`, `gh label list`). Read only: change nothing in the repository. Note what exists,
  the conventions, and the base questions it already answers, then
  `plan-state step S2 done --note "<short scan notes>"`.

## S3: Base questions

1. `plan-state step S3 working`.
2. For Q-08 collect the GitHub owner/name in the Plan tab. For Q-20 offer public first for new
   projects. Never infer consent from a default or change an existing repository. If owner/name
   is missing or unclear, ask a follow-up in S4 before finishing intake. Preserve the recorded
   questions and their order.
   Ask every base question of the recorded copy, in its order: `plan-state ask Q-NN --option "<likely answer>" ...`,
   with two to four likely answers. Where S2 found the answer, add `--proposed "<answer> (<where it was found>)"`,
   and give that proposed answer, exactly as he would record it, as the first option too, so the Plan tab offers it.
3. `plan-state wait answers --step S3`. Tell Simon in one short message how many questions wait for him,
   which questions the repository already answers (their first option is that answer), and where: "Answer them in
   the Plan tab, one at a time." Never list the questions here: the Plan tab shows each one with its likely answers. Stop.
4. Record his answers as above. The wait ends once no question is open. If he left some for later, ask
   them again: run `plan-state wait answers --step S3`, and again after each answer while any is still
   left for later, because one answer ends that wait. Each time it waits again, tell Simon in one line how many
   questions wait and "Answer them in the Plan tab, one at a time." S3 is done only when every base question is
   answered or not applicable. Then `plan-state step S3 done`.

## S4: Follow-up questions

1. `plan-state step S4 working`. Ask only after every base question is answered (WF-04).
2. Ask the questions this idea and the S3 answers raise: `plan-state ask F-NN --text "<question>" --option "<likely answer>" ...`.
   End the text of a question that blocks the plan with "(This blocks the plan.)", so Simon sees it in the Plan
   tab before he leaves it for later. When one he left for later becomes a `type:decision` issue, leave out that
   ending, since he decided it does not block.
   Add `--not-blocking` to a question that need not be settled before the PRD and the stack: it becomes a
   `type:decision` issue when the backlog is created (S9 and S10), since a new repository does not exist
   before S8 (IDEA-05).
3. If you asked any, `plan-state wait answers --step S4`, tell Simon how many follow-up questions wait for him:
   "Answer them in the Plan tab, one at a time.", and stop. Record the answers; ask more if
   they raise more. If the idea raises no follow-up question, go straight to step 4.
   The "(This blocks the plan.)" ending is the only warning: if Simon still leaves such a question for later
   in the Plan tab, that is his decision that it does not block, and it becomes a `type:decision` issue.
4. When every follow-up question is answered or left for later and you have
   no more, run `plan-state wait followUpsDone` and stop, so Simon can say he is done in the Plan tab.
   On his reply (the notice line, or `plan-state followups-done` if he types it anyway), run
   `plan-state step S4 done`. The writer refuses S4 done before he has said so.
   While the plan waits for him to say he is done, nothing in S4 changes until he replies. If he gives
   another question instead (`moreFollowUps` in the Plan tab, or `plan-state more-follow-ups` when he
   types it), the wait ends: ask that question as the next `F-NN`, wait for its answer, and wait again
   for him to say he is done. Once he has said so, no new follow-up question can be asked.
5. Stop. S5 onwards are not part of this skill.

## Each time you stop

Say in two or three sentences where the plan stands and what it waits for. Give each new answer as a
dated decision, "Simon decided on YYYY-MM-DD: …", the date taken from its `answeredAt` (IDEA-04).

[A sample run of S1 to S4](references/sample-run.md) shows every command in order. A test runs it.
