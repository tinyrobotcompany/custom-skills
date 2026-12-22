# PS: the S5 stack review skill (`plan-stack`)

S5 covers stack review and Plan tab approval A1 (Switchboard #205, #208, #211, #212, #213, #215).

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
- PS5 Process S5/A1 tab replies in order. Leave later waits untouched. Approval records the note,
  marks S5 done and adds one stepDone with the same time, author and source (simon, tab).
  Request changes records the text and leaves S5 working. Both end the wait. Comments keep it open.
  Prefix row comments with "On <row id>: " and truncate at 4,000 characters with a final ellipsis.
  Archive full replies in replies/done/ after saving plan.json. Never record one twice.
- PS6 Each approval wait records its opening revision. Comments advance the plan revision without invalidating
  replies to that review. A new wait rejects previous revisions. Only one decision acts even in a batch.
  Refusals use the Plan tab's replyProblems.
- PS7 No terminal command approves, requests changes, completes or skips a step closed by approval, even with
  --by simon. Only the Plan tab decides. Evals offer no skip. Skipping remains unavailable until the tab supports it.

## The skill (`plan-stack`)

- PS8 It reads the standard stack from `~/.codex/AGENTS.md` §11 and records the file, section, date and `sha256` it read.
- PS9 For each of the nine layers it proposes `keep`, `change` or `notApplicable` from the S3 and S4 answers, with at
  least one alternative (for and against), facts checked today (UTC, enforced on recording) with an `https` source, and the
  ADR to write in S7 for a change. It never writes `plan.json` or `stack-review.json` itself, only through `plan-state`.
- PS10 After `wait approval A1` it says in one line "The stack review waits for A1: review it in the Plan tab." and stops.
- PS11 On a request for changes it reads Simon's text and comments, revises the review, records it again and waits again.
  On an approval it says S5 is done and hands S6 to `plan-prd`.
- PS12 The `plan` skill hands S5 to `plan-stack`; it hands S6 to `plan-prd` after A1.

## Contracts

- PS13 `plan/contracts` gets `stack-review.schema.json` and the current `plan-contracts.mjs` and `json-schema-lite.mjs`,
  copied from Switchboard `main` and recorded in `SOURCE.json` with their `sha256`; a test fails when a copy differs.

## Change wording (feedback 10)

- PSR4 Each change names only the proposal in choice. Start the reason with what changes for the
  reader, then explain why and when to switch back. Put question IDs only in basedOn. Use a title
  without an ADR prefix and one short sentence each for and against every alternative.
