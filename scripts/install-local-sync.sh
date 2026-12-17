#!/usr/bin/env bash
# One-time setup per machine: link everything now and install a macOS LaunchAgent that
# re-runs scripts/sync-local.sh on a schedule:
#   bash scripts/install-local-sync.sh             once a month (day 1, 09:00; a missed run
#                                                  happens on next wake). For other users.
#   bash scripts/install-local-sync.sh --on-merge  at login and every 15 minutes: a merge to
#                                                  custom-skills main reaches this machine within
#                                                  15 minutes. Each run is one quiet git fetch.
#   bash scripts/install-local-sync.sh --weekly    at login and every Monday at 09:00 (a missed run
#                                                  happens on next wake). Simon's Macs.
# Re-running the installer switches between them. Sync manually at any time with:
#   bash ~/Projects/Applications/custom-skills/scripts/sync-local.sh
#
# Run from the main clone that the skill links point at (not from a worktree).
# Remove with:
#   launchctl bootout "gui/$(id -u)/local.custom-skills.sync"
#   rm ~/Library/LaunchAgents/local.custom-skills.sync.plist
set -euo pipefail

usage() { echo "Usage: install-local-sync.sh [--weekly | --on-merge | --monthly]" >&2; exit 2; }
# At most one schedule option, so the result never depends on argument order.
[ "$#" -le 1 ] || usage
schedule=monthly
case "${1:-}" in
  "") ;;
  --weekly) schedule=weekly ;;
  --on-merge) schedule=on-merge ;;
  --monthly) schedule=monthly ;;
  *) usage ;;
esac

SKILLS_REPO="${SKILLS_REPO:-$(cd "$(dirname "$0")/.." && pwd)}"
LAUNCH_AGENTS_DIR="${LAUNCH_AGENTS_DIR:-$HOME/Library/LaunchAgents}"
LABEL="local.custom-skills.sync"
PLIST="$LAUNCH_AGENTS_DIR/$LABEL.plist"
LOG_DIR="$HOME/Library/Logs"

# The LaunchAgent is installed even if the first sync fails, but the failure is still
# reported through the exit code at the end.
sync_rc=0
SKILLS_REPO="$SKILLS_REPO" bash "$(dirname "$0")/sync-local.sh" || sync_rc=$?

if [ "$schedule" = on-merge ]; then
  schedule_keys='  <key>StartInterval</key>
  <integer>900</integer>
  <key>RunAtLoad</key>
  <true/>'
  mode_env='    <key>CUSTOM_SKILLS_SYNC_MODE</key>
    <string>poll</string>
'
elif [ "$schedule" = weekly ]; then
  schedule_keys='  <key>StartCalendarInterval</key>
  <dict>
    <key>Weekday</key>
    <integer>1</integer>
    <key>Hour</key>
    <integer>9</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
  <key>RunAtLoad</key>
  <true/>'
  mode_env=''
else
  schedule_keys='  <key>StartCalendarInterval</key>
  <dict>
    <key>Day</key>
    <integer>1</integer>
    <key>Hour</key>
    <integer>9</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>'
  mode_env=''
fi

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
${mode_env}  </dict>
${schedule_keys}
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
echo "Installed $PLIST ($schedule schedule)"
if [ "$sync_rc" -ne 0 ]; then
  echo "ERROR: initial sync failed (exit $sync_rc); fix the ERROR lines above, then run scripts/sync-local.sh again." >&2
  exit "$sync_rc"
fi
