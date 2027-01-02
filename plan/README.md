# Plan: the standard workflow definition

This folder is also the `plan` skill ([SKILL.md](SKILL.md)), which runs the workflow; `plan-intake`
runs S1 to S4. Both change a plan only through the writer described below.

`workflow.json` defines the standard planning workflow once, for every project: steps S1–S12, approval
points A1–A7 and the base questions asked in S3. It is the single source the planner skills read
(Switchboard Plan PRD WF-01; Switchboard ADR-0012). No skill and no Switchboard code keeps its own list.

| Field | Meaning |
|---|---|
| `name`, `version` | The workflow and its version. A plan records the version it started with and keeps it |
| `steps[]` | In order: `id`, `name`, what happens (`does`), `output`, `exit` condition, the `approval` point at its exit (or `null`), and whether it `repeats` (S11 and S12 do) |
| `approvals[]` | Each approval point and the step it closes. Only Simon can give one |
| `questions[]` | The base questions, in the order they are asked, each with its `group`. All are asked in S3 |
| `rules` | Steps run in order; `onceOnly` steps run once per project; "not applicable" needs a recorded reason; base questions come before follow-up questions |

`workflow.schema.json` is its JSON Schema. `scripts/tests/plan-workflow.test.mjs` checks the file
against the rules above.

## Changing the workflow

A change is a pull request on this file that raises `version`. A change to an approval point also
needs an ADR. Plans already started keep the version they recorded.

## Writing a plan's state

The planner skills change a plan state file only through `scripts/plan-state.mjs` (ADR 0002). Run
`node plan/scripts/plan-state.mjs` without arguments for its commands. Every write is checked against
Switchboard's schema and plan rules first, copied unchanged in `contracts/` from the Switchboard commit
named in `contracts/SOURCE.json`. To take a newer contract, copy the files at that commit and update
`SOURCE.json` in the same PR. `scripts/tests/plan-state.test.mjs` tests the writer.

## S10 publication

After A5, request publication explicitly. The planner follows `plan-backlog` to apply the outstanding GitHub actions. The writer only reads GitHub. It verifies the organisation project and saves a private `board.json` before recording S10 as done. Resume the same project after an interruption. No workflow upgrade or agent start is involved.
