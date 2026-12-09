---
"custom-skills": patch
---

Add the missing local pre-commit hook: `.githooks/pre-commit` runs `scripts/test.sh` on the staged snapshot, which runs every Node and shell test with an 80% line-coverage gate. Run `sh scripts/setup-hooks.sh` once per clone to activate it. Worktrees now go in the gitignored `.worktrees/` folder inside the clone; the README and the Codex notes in the global instructions no longer say to put them outside.
