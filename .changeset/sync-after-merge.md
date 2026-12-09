---
"custom-skills": minor
---
`install-local-sync.sh --on-merge` installs the sync LaunchAgent to run at login and every 15 minutes, so a merge to `main` (skills, `AGENTS.md`, `CLAUDE.md`) reaches that Mac within 15 minutes. These runs make one quiet fetch, log nothing when `main` has not moved, and notify only after 24 hours without a successful fetch, then at most once a day. The default installer stays monthly for other users. To switch, re-run the installer with or without `--on-merge`.
