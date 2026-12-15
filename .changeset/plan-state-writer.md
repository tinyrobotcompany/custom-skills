---
"custom-skills": minor
---
New `plan/scripts/plan-state.mjs`: the planner skills for Switchboard's Plan tab now change a plan's state file only through this script, which checks every change against Switchboard's schema and rules before writing, so the Plan tab never reads a broken file. Answers typed in the planner's terminal and replies from the Plan tab are recorded the same way. Switchboard's contract files are kept as pinned copies in `plan/contracts/` (ADR 0002).
