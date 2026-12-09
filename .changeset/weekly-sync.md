---
"custom-skills": minor
---
New `--weekly` schedule for the local sync: `bash scripts/install-local-sync.sh --weekly` runs the sync at login and every Monday at 09:00 (a missed run happens on next wake), with the usual fetch retries. Simon's Macs move to it from `--on-merge`, so a merge to `main` now reaches them within a week instead of 15 minutes; run `scripts/sync-local.sh` for an immediate update. The global `AGENTS.md` and `CLAUDE.md` describe the new schedule. `--on-merge` and the monthly default are unchanged.
