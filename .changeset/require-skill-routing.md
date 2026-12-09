---
"custom-skills": patch
---
Every skill must now be routed in `global-instructions/AGENTS.md`. The pre-commit hook and CI fail when a skill folder has no row in the §1 routing table, or when the table names a skill that no longer exists, so a new skill cannot reach main without telling agents when to load it.
