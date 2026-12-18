# PS: the S5 stack review skill (`plan-stack`)

Step S5 of a Switchboard plan: the planner drafts the stack review, Simon approves it (A1) in the Plan tab, never in
the terminal. Each rule is named by a test. The stack review file's contract is Switchboard's
`docs/contracts/stack-review.md` (#205); the Plan tab side is Switchboard's APB and APU rules (#208, #211, #212).

## The writer (`plan-state`)

- PS1 `plan-state review --file <path>` records the S5 stack review, only while S5 is working and the plan waits for
  nothing. The file is read once, a plain file of at most 1 MiB, never through a link; it is checked with
  `stack-review.schema.json`, then `stackReviewProblems` against the plan. Any problem refuses it whole and names the
  first one. Both the draft and formatted UTF-8 output must fit 1 MiB before any file changes.
- PS2 It writes `stack-review.json` (0600) in the plan folder by a temporary file and a rename, then records the S5 output
  (`stack-review`, kind `stackReview`, its `parts` the nine layers in order) and raises the plan's revision.
- PS3 The review is recorded again only while S5 is working: before the wait, as often as the planner revises it, or
  after a request for changes was acted on. Never while the plan waits for A1, never once S5 is done, and never on
  comments alone (Switchboard APB20, #210).
- PS4 `plan-state wait approval A1 --step S5` needs a recorded review and makes the plan wait for A1 on that one
  output, so the Plan tab offers "Review A1". A request for changes ends the wait. Each recorded review adds an
  `outputRecorded` history entry, `stack-review sha256 <sha256 of stack-review.json>`. The plan rules (Switchboard RR3,
  RR14, RR15, #213) refuse waiting for A1 again until a review different from every rejected one is recorded.
- PS5 `plan-state replies` acts on A1 replies in the order they were sent: `approve` records the approval (with its
  note), adds one stepDone for S5 at the same time (simon, tab), marks S5 done and ends the wait; `requestChanges` records Simon's text, ends the wait and leaves S5 working;
  `comment` records the comment as "On <row id>: <text>" when it names a row (cut to 4,000 characters, ending "…"; the
  whole reply stays in `replies/done/`) and does not end the wait. Each reply moves to `done/` only after `plan.json`
  is written, and a reply already recorded is never recorded twice, as today.
- PS6 Each approval wait records its opening revision. Comments advance the plan revision without invalidating
  replies to that review. A new wait rejects previous revisions. Only one decision acts even in a batch.
  Refusals use the Plan tab's replyProblems.
- PS7 No terminal command approves, requests changes, completes or skips a step closed by approval, even with
  --by simon. Only the Plan tab decides. Skipping remains unavailable until the tab supports it.

## The skill (`plan-stack`)

- PS8 It reads the standard stack from `~/.codex/AGENTS.md` §11 and records the file, section, date and `sha256` it read.
- PS9 For each of the nine layers it proposes `keep`, `change` or `notApplicable` from the S3 and S4 answers, with at
  least one alternative (for and against), the facts it checked to be current (an `https` source and the date), and the
  ADR to write in S7 for a change. It never writes `plan.json` or `stack-review.json` itself, only through `plan-state`.
- PS10 After `wait approval A1` it says in one line "The stack review waits for A1: review it in the Plan tab." and stops.
- PS11 On a request for changes it reads Simon's text and comments, revises the review, records it again and waits again.
  On an approval it says S5 is done and stops: S6 is not available yet.
- PS12 The `plan` skill hands S5 to `plan-stack`; it still stops before S6.

## Contracts

- PS13 `plan/contracts` gets `stack-review.schema.json` and the current `plan-contracts.mjs` and `json-schema-lite.mjs`,
  copied from Switchboard `main` and recorded in `SOURCE.json` with their `sha256`; a test fails when a copy differs.
