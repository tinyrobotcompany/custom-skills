---
"custom-skills": minor
---
Add plan-stack for step S5 of a Switchboard plan: the planner drafts the stack review, records it through plan-state (new `review` and `wait approval A1` commands), and Simon approves it or asks for changes in the Plan tab only. plan-state now acts on approve, request-changes and comment replies, refuses to finish S5 or answer an approval from the terminal, and carries the stack review contract copied from Switchboard. After merge, sync local skills and start a new planner session.
