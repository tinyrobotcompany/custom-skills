#!/usr/bin/env bash
# One-time setup per machine: link everything now and install a macOS LaunchAgent
# that re-runs scripts/sync-local.sh once a month (day 1, 09:00; a missed run happens on next wake).
# Sync manually at any time, e.g. right after merging a custom-skills PR:
#   bash ~/Projects/Applications/skills/scripts/sync-local.sh
#
# Run from the main clone that the skill links point at (not from a worktree):
#   bash scripts/install-local-sync.sh
# Remove with:
#   launchctl bootout "gui/$(id -u)/local.custom-skills.sync"
#   rm ~/Library/LaunchAgents/local.custom-skills.sync.plist
set -euo pipefail

SKILLS_REPO="${SKILLS_REPO:-$(cd "$(dirname "$0")/.." && pwd)}"
LAUNCH_AGENTS_DIR="${LAUNCH_AGENTS_DIR:-$HOME/Library/LaunchAgents}"
LABEL="local.custom-skills.sync"
PLIST="$LAUNCH_AGENTS_DIR/$LABEL.plist"
LOG_DIR="$HOME/Library/Logs"

# The LaunchAgent is installed even if the first sync fails, but the failure is still
# reported through the exit code at the end.
sync_rc=0
SKILLS_REPO="$SKILLS_REPO" bash "$(dirname "$0")/sync-local.sh" || sync_rc=$?

mkdir -p "$LAUNCH_AGENTS_DIR" "$LOG_DIR"
cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>/bin/bash</string>
    <string>$SKILLS_REPO/scripts/sync-local.sh</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>SKILLS_REPO</key>
    <string>$SKILLS_REPO</string>
    <key>PATH</key>
    <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
  </dict>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Day</key>
    <integer>1</integer>
    <key>Hour</key>
    <integer>9</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>$LOG_DIR/custom-skills-sync.log</string>
  <key>StandardErrorPath</key>
  <string>$LOG_DIR/custom-skills-sync.log</string>
</dict>
</plist>
EOF

if [ "${SKIP_LAUNCHCTL:-0}" != "1" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  launchctl bootstrap "gui/$(id -u)" "$PLIST"
  echo "LaunchAgent $LABEL loaded; log at $LOG_DIR/custom-skills-sync.log"
fi
echo "Installed $PLIST"
if [ "$sync_rc" -ne 0 ]; then
  echo "ERROR: initial sync failed (exit $sync_rc); fix the ERROR lines above, then run scripts/sync-local.sh again." >&2
  exit "$sync_rc"
fi
