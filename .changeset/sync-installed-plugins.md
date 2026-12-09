---
"custom-skills": minor
---
The local sync now keeps installed plugins up to date. When a plugin from `plugins/` (today security-and-compliance) is already installed in Codex or Claude, each sync brings it to the version custom-skills `main` declares, from the tinyrobotcompany/plugins marketplace, and retries quietly until that version has been published there. A Codex install from a retired marketplace is moved to `tinyrobot-plugins`. Plugins that are not installed are never installed. Restart Claude Code to load an updated plugin. A machine with no plugin installed does not need `jq`, and a Codex or Claude command that fails or prints unreadable output fails the sync with a notification.
