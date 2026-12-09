---
"custom-skills": patch
---
`install-local-sync.sh` now rejects more than one schedule option (for example `--on-merge --monthly`) instead of letting the last one win, and installs nothing in that case.
