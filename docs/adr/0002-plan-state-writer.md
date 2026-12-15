# ADR 0002: The planner skills change plan state only through a writer script

Date: 2026-12-14. Status: accepted by Simon on 2026-12-14.

## Context and decision

Switchboard's Plan tab and the planner skills share a plan through `<state>/plans/<plan-id>/plan.json`
(Switchboard ADR-0011, ADR-0013). Switchboard PRD SKL-12 asks that every state file a skill writes
passes Switchboard's schema, and SKL-13 that the file is kept up to date as the skill works. A skill is
instructions an agent follows. An agent editing JSON by hand cannot be relied on to keep a valid file
at every step, and a bad file is refused whole by the Plan tab.

The skills therefore never edit `plan.json` themselves. They run `plan/scripts/plan-state.mjs` (Node.js
22 standard library), one command per change: `start`, `step`, `ask`, `wait`, `answer` (typed in the
terminal) and `replies` (Simon's replies from the Plan tab). Each command reads the file, makes one
change, raises `revision`, checks the result against the schema and plan rules, and only then writes
it (a temporary file, then rename, mode 0600). A refused change leaves the file as it was and prints why.
Because Switchboard may allow this one command to run unprompted, the script keeps to its boundary: it
writes only in a plan folder inside `<state>/plans/` and in `<state>/plans/_workflows/` (`<state>` worked
out as Switchboard does, `Switchboard__StateDirectory` or `~/.switchboard`, and compared by real path),
and refuses
any of those folders, `replies/`, `replies/done/`, `plan.json` or a workflow copy that is a link. It follows only its own
`plan/workflow.json` (never a file passed in), checks a new plan in full before writing anything, checks
`plan.json` and the workflow copy against their schemas before using anything in them (the planner's
file tools can also write there), refuses a `plan.json` whose id is not its folder's name, reads every
file only within the contract's size limits (also when it checks `plan.json` again before writing), and writes through a temporary file created exclusively.
Each folder and file must be the kind it should be (a folder, or a file) before it is used; an entry
in `replies/` named like a reply that is a folder or a link is refused, not passed over. One command
at a time works on a plan: it holds an exclusive lock file (`.plan.lock`) from reading to writing, and a
second command is refused and run again. A lock left by a process that has died is taken over by
renaming it away and checking it is still the dead one (so two commands cannot both take it), and a
command removes the lock only if it is still its own. Just
before writing, the script also checks that `plan.json` still holds exactly the text it read, which
catches any edit made meanwhile by the planner's file tools, so no change is silently lost.
These checks guard against mistakes and against the planner's own tools, which can write files in the
plan folder but cannot make links. Each folder is checked again right before it is written to. They do
not guard against another program running as the same user, which could swap a folder for a link
between a check and a write, but could equally write anywhere the user can without this script.
`replies` acts on answers and on "follow-ups done", each checked against the plan as Simon saw it, and
only under the name Switchboard gives it (`<target>-r<revision>.json`, created exclusively), so a
question gets at most one reply per revision; a reply under any other name is set aside unused.
Replies on approvals (approve, request changes, comment) are left in `replies/` for the approval skills
that come with Switchboard PL3. `replies` saves the plan before it moves the replies to `replies/done/`. If a move fails after the save,
the command still succeeds and warns the planner to run `replies` again; a reply already recorded in
`history` is then only set aside, so the retry is clean. An archived reply is never overwritten: a
duplicate is set aside beside it under a unique name.
Answers typed in the terminal and replies from the Plan tab go through the same code, so they give the
same result. A terminal answer waits while a Plan tab reply written at the same revision is waiting, so
recording one never makes the other stale: the planner runs `replies` first.
"Follow-up questions done" can be said in either place too (`followups-done` in the terminal), and only
once no follow-up question is unanswered. Simon leaving a follow-up question for later is his decision
that it does not block: it becomes a `type:decision` issue (IDEA-05). Instead, Simon can give
another question (`moreFollowUps` in the Plan tab, `more-follow-ups` in the terminal), which opens a new
round. S4 is done only after his last word on a round is "done", and no question is asked after it.
S1, S3 and S4 are never marked not applicable, and S2 is not applicable exactly when the repository is
new: an existing one is always scanned (IDEA-02). Only Simon's reply ends a wait: while the plan waits for him in a step, nothing
in that step changes (no new question, no other wait, no change of step), so a reply he writes is never
made stale by the planner. A wait for answers ends once no question in the step is open; one he left
for later counts as his reply. Steps only move forward (not started, working, done, or not
applicable); reopening a step comes with the A7 changes in Switchboard PL3.

Every change to the script keeps these rules, and its tests check each one:

1. Every file is read through one bounded reader: opened once without following a link, and never
   read past its size limit, even if it grows after it was checked.
2. `plan.json` is replaced only if it still holds exactly the text the command read; a new file
   (a plan, a workflow copy, a lock, an archived reply) never replaces one already there.
3. Each reply acts at most once: only under its contract name, and never again once in `history`.
4. Nothing in a step that waits for Simon changes until his reply, and steps only move forward.
5. Every plan written passes Switchboard's schema and plan rules, or nothing is written.

### S1 to S4: what the writer allows

Every rule below is refused by the writer when broken, and tested in `scripts/tests/plan-state.test.mjs`.

| Step | Starts when | Ends when | Never |
|---|---|---|---|
| S1 Intake | `start` | `step S1 done --note` with the idea restated in one paragraph | not applicable |
| S2 Repository scan | S1 is done, and the repository exists (`--existing` needs its local path) | `step S2 done --note` with the scan notes; for a new repository, `step S2 notApplicable --by planner` instead | not applicable for an existing repository; scanned for a new one |
| S3 Base questions | S2 is finished | every base question is answered or not applicable (Switchboard's plan rules) | not applicable; base questions out of order |
| S4 Follow-up questions | S3 is done | Simon's last word on a round is "done" (`followUpsDone`), no question is unanswered (one he left for later does not block) | not applicable; a question after his "done" |

Waits: `wait answers` needs a question to wait for (S3: open or left for later; S4: open); `wait followUpsDone` needs the follow-up questions settled, and after Simon's
"more follow-ups" a question asked and answered since. Only Simon's reply ends a wait, and nothing in a
waiting step changes. Steps after S4 are marked not applicable only by Simon.

The schema and rules belong to Switchboard. `plan/contracts/` holds unchanged copies of
`plan-state.schema.json`, `plan-reply.schema.json`, `plan-contracts.mjs` and `json-schema-lite.mjs`, and
`plan/contracts/SOURCE.json` names the Switchboard commit and the SHA-256 of each file. A test fails if
a copy is edited without updating `SOURCE.json`.

## Options considered

- The agent writes the JSON and then runs a checker: needs the same copies, and a bad file must be
  repaired by hand.
- Switchboard ships the writer as a command: no copies, but it is .NET backend work and would hold the
  skills back until then.
- A writer script in custom-skills with pinned copies (chosen): fully testable offline with
  `node --test`, available to Claude Code and Codex alike.

## Consequences

- A change to Switchboard's plan contracts must be copied here by hand: copy the files at the new
  commit and update `SOURCE.json` in the same PR. Neither repository's CI can see the other, so this is
  not checked automatically. Switchboard's contract PRs should say when a copy is due.
- Claude Code's `--add-dir` grants its file tools, not a command it runs. The planner writes through
  the script, so when Switchboard starts the planner it must allow that one command (for Claude Code, an
  allow rule for `node <skills>/plan/scripts/plan-state.mjs`) rather than rely on `--add-dir` alone.
  This also lets the planner write the workflow copy in `<state>/plans/_workflows/`, which is outside
  the plan folder. Recorded for Switchboard #168.
- A "later" answer is recorded with an empty `answer` and its date, because the plan rules require both
  on every question that is not open.

## Validation and review triggers

`scripts/tests/plan-state.test.mjs` checks that every step from S1 to S4 leaves a sound file, that
refused changes leave it unchanged, that terminal answers and Plan tab replies match, and that stale or
unreadable replies are set aside. Revisit when Switchboard's contracts change, when the Codex planner
arrives (Switchboard PL5), or if Switchboard gains its own writer command.
