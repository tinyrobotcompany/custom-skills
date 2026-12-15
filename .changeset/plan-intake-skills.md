---
"custom-skills": minor
---
Adds the `plan` and `plan-intake` skills, which take an idea through steps S1 to S4 of Switchboard's
planning workflow (intake, repository scan, base and follow-up questions) and keep the plan state
current through the plan-state writer. The writer gains `followups-done`, so Simon can say the
follow-up questions are done in the terminal as well as in the Plan tab. Run `scripts/sync-local.sh`
to install the two skills.
