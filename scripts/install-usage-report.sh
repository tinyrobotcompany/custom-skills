#!/usr/bin/env bash
# One-time setup per machine for the weekly usage report email (macOS, Apple Mail).
#
#   bash scripts/install-usage-report.sh --to you@example.com [--repo owner/name ...]
#
# Writes a private config (~/.config/usage-report/config.json, mode 600) holding the
# recipient and the repositories whose Codex PR reviews are counted. The recipient is
# never committed to this repository. Re-running without --to keeps the existing config.
# Installs the LaunchAgent local.usage-report.weekly: every Monday at 08:00 (a missed
# run happens on next wake), it emails the previous Monday-to-Sunday week once.
# Remove with:
#   launchctl bootout "gui/$(id -u)/local.usage-report.weekly"
#   rm ~/Library/LaunchAgents/local.usage-report.weekly.plist
set -euo pipefail

REPO_ROOT="$(cd "$(dirname "$0")/.." && pwd)"
LAUNCH_AGENTS_DIR="${LAUNCH_AGENTS_DIR:-$HOME/Library/LaunchAgents}"
LABEL="local.usage-report.weekly"
PLIST="$LAUNCH_AGENTS_DIR/$LABEL.plist"
CONFIG_DIR="$HOME/.config/usage-report"
CONFIG="$CONFIG_DIR/config.json"
LOG="$HOME/Library/Logs/usage-report.log"
DEFAULT_REPOS=(tinyrobotcompany/Tempo tinyrobotcompany/Pico_Pie tinyrobotcompany/Waveform_One
  simonholmes001/voxa simonholmes001/deja-groove simonholmes001/custom-skills)

to=""
repos=()
while [ $# -gt 0 ]; do
  case "$1" in
    --to) to="${2:?--to needs an address}"; shift 2 ;;
    --repo) repos+=("${2:?--repo needs owner/name}"); shift 2 ;;
    *) echo "Unknown argument: $1" >&2; exit 2 ;;
  esac
done
[ ${#repos[@]} -gt 0 ] || repos=("${DEFAULT_REPOS[@]}")

NODE="$(command -v node || true)"
[ -n "$NODE" ] || { echo "ERROR: node not found in PATH" >&2; exit 1; }

if [ -n "$to" ]; then
  mkdir -p "$CONFIG_DIR"
  (umask 077 && TO="$to" "$NODE" -e '
    const repos = process.argv.slice(1); // with -e, arguments start at argv[1]
    process.stdout.write(JSON.stringify({ to: process.env.TO, repos }, null, 2) + "\n");
  ' "${repos[@]}" > "$CONFIG")
  chmod 600 "$CONFIG"
  echo "Wrote $CONFIG"
elif [ ! -f "$CONFIG" ]; then
  echo "ERROR: no recipient. Run again with --to <address>." >&2
  exit 1
else
  if ! "$NODE" -e '
    const c = JSON.parse(require("fs").readFileSync(process.argv[1], "utf8"));
    const ok = typeof c.to === "string" && c.to.trim() !== ""
      && Array.isArray(c.repos) && c.repos.every((r) => typeof r === "string");
    process.exit(ok ? 0 : 1);
  ' "$CONFIG" 2>/dev/null; then
    echo "ERROR: $CONFIG is invalid (it needs a recipient \"to\" and a \"repos\" list). Run again with --to <address>." >&2
    exit 1
  fi
  chmod 600 "$CONFIG"
  echo "Keeping existing $CONFIG (permissions set to 600)"
fi

# sed, not ${s//x/y}: bash 5.2 reads & in a replacement as the matched text, bash 3.2 does not.
xml() { printf '%s' "$1" | sed -e 's/&/\&amp;/g' -e 's/</\&lt;/g' -e 's/>/\&gt;/g'; }

mkdir -p "$LAUNCH_AGENTS_DIR" "$(dirname "$LOG")"
cat > "$PLIST" <<EOF
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>Label</key>
  <string>$LABEL</string>
  <key>ProgramArguments</key>
  <array>
    <string>$(xml "$NODE")</string>
    <string>$(xml "$REPO_ROOT/tools/usage-report/bin/usage-report.mjs")</string>
    <string>--send</string>
  </array>
  <key>EnvironmentVariables</key>
  <dict>
    <key>PATH</key>
    <string>/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin</string>
  </dict>
  <key>StartCalendarInterval</key>
  <dict>
    <key>Weekday</key>
    <integer>1</integer>
    <key>Hour</key>
    <integer>8</integer>
    <key>Minute</key>
    <integer>0</integer>
  </dict>
  <key>StandardOutPath</key>
  <string>$(xml "$LOG")</string>
  <key>StandardErrorPath</key>
  <string>$(xml "$LOG")</string>
</dict>
</plist>
EOF

if [ "${SKIP_LAUNCHCTL:-0}" != "1" ]; then
  launchctl bootout "gui/$(id -u)/$LABEL" 2>/dev/null || true
  launchctl bootstrap "gui/$(id -u)" "$PLIST"
  echo "LaunchAgent $LABEL loaded; log at $LOG"
fi
echo "Installed $PLIST"
