---
"custom-skills": patch
---

Codex now loads skills from per-skill links instead of a link to the whole clone, like Claude. The next sync replaces the old `~/.codex/skills` link with a real folder, moves Codex's built-in `.system` skills into it, and links each skill. Codex can no longer see anything else inside the clone, so skill copies in branch worktrees are never loaded. Worktrees now go in the gitignored `.worktrees/` folder inside the clone; the README and the global instructions no longer say to put them outside.

A failed Codex directory migration now stops Codex linking and pruning while Claude sync continues. Relative and aliased links to the clone preserve built-in system skills.
