---
"custom-skills": patch
---
CI now runs on Ubuntu instead of macOS. GitHub repeatedly failed to assign a macOS runner within the job's 15 minutes, which cancelled `CI Required` before any step ran and, on `main`, held back the release and plugin publication. The LaunchAgent plist tests now use a small portable plist reader (`scripts/tests/plist-tool.mjs`); on a Mac the hook still also validates them with `plutil -lint`. The usage-report installer now escapes `&`, `<` and `>` in paths the same way on every bash version (bash 5.2 used to turn `<` into `<lt;`, producing an invalid plist).
