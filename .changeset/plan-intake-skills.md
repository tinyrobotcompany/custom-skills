---
"custom-skills": minor
---
Adds the `plan` and `plan-intake` skills, which take an idea through steps S1 to S4 of Switchboard's
planning workflow (intake, repository scan, base and follow-up questions) and keep the plan state
current through the plan-state writer. The writer gains `followups-done` and `more-follow-ups`, so
Simon can end the follow-up questions or ask another one in the terminal as well as in the Plan tab,
and it now enforces S3 and S4's rules itself: a wait always has something to wait for, blocking
follow-up questions are settled before S4 ends, and S1, S3 and S4 are never skipped. The contract
copies are updated to Switchboard 708a920. Run `scripts/sync-local.sh` to install the two skills.
