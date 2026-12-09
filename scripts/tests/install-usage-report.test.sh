#!/usr/bin/env bash
# Behaviour tests for scripts/install-usage-report.sh, run against a throwaway HOME.
set -euo pipefail

INSTALL="$(cd "$(dirname "$0")/.." && pwd)/install-usage-report.sh"
failures=0
tests=0
fail() { echo "  FAIL: $*"; failures=$((failures + 1)); }
# Portable checks: the plist tool runs everywhere; Apple's plutil also checks it where macOS has it.
PLIST_TOOL="$(cd "$(dirname "$0")" && pwd)/plist-tool.mjs"
plist_lint() { node "$PLIST_TOOL" lint "$1" >/dev/null || return 1; if command -v plutil >/dev/null 2>&1; then plutil -lint "$1" >/dev/null; fi; }
mode() { ls -ld "$1" | cut -c1-10; }

run_test() {
  tests=$((tests + 1))
  echo "- $1"
  WORK="$(mktemp -d)"
  export HOME="$WORK/home" LAUNCH_AGENTS_DIR="$WORK/LaunchAgents" SKIP_LAUNCHCTL=1
  mkdir -p "$HOME"
  "$1"
  rm -rf "$WORK"
}

config() { echo "$HOME/.config/usage-report/config.json"; }
plist() { echo "$LAUNCH_AGENTS_DIR/local.usage-report.weekly.plist"; }

test_writes_private_config_with_recipient_and_default_repos() {
  bash "$INSTALL" --to me@example.invalid >/dev/null
  [ -f "$(config)" ] || { fail "config not written"; return; }
  node -e 'const c=require(process.argv[1]); if(c.to!=="me@example.invalid") process.exit(1); if(!c.repos.includes("simonholmes001/voxa")) process.exit(2)' "$(config)" \
    || fail "config does not hold the recipient and default repos"
  [ "$(mode "$(config)")" = "-rw-------" ] || fail "config is not private (600)"
}

test_custom_repos_replace_the_defaults() {
  bash "$INSTALL" --to me@example.invalid --repo a/b --repo c/d >/dev/null
  node -e 'const c=require(process.argv[1]); process.exit(JSON.stringify(c.repos)==="[\"a/b\",\"c/d\"]"?0:1)' "$(config)" \
    || fail "custom repos not used"
}

test_existing_config_is_kept_when_no_recipient_is_given() {
  mkdir -p "$(dirname "$(config)")"
  echo '{"to":"kept@example.invalid","repos":["x/y"]}' > "$(config)"
  bash "$INSTALL" >/dev/null
  grep -q 'kept@example.invalid' "$(config)" || fail "existing config was overwritten"
}

test_existing_config_is_made_private_again() {
  mkdir -p "$(dirname "$(config)")"
  echo '{"to":"kept@example.invalid","repos":[]}' > "$(config)"
  chmod 644 "$(config)"
  bash "$INSTALL" >/dev/null
  [ "$(mode "$(config)")" = "-rw-------" ] || fail "existing config left readable by others"
}

test_refuses_an_existing_config_that_cannot_send() {
  mkdir -p "$(dirname "$(config)")"
  for bad in 'not json' '{"repos":["a/b"]}' '{"to":"","repos":[]}' '{"to":"me@example.invalid","repos":"a/b"}'; do
    printf '%s' "$bad" > "$(config)"
    rm -f "$(plist)"
    if bash "$INSTALL" >/dev/null 2>&1; then fail "accepted invalid existing config: $bad"; fi
    [ ! -f "$(plist)" ] || fail "LaunchAgent written for invalid config: $bad"
  done
}

test_refuses_to_install_without_any_recipient() {
  if bash "$INSTALL" >/dev/null 2>&1; then fail "installed without a recipient"; fi
  [ ! -f "$(plist)" ] || fail "LaunchAgent written without a recipient"
}

test_launch_agent_runs_weekly_on_monday_at_eight() {
  bash "$INSTALL" --to me@example.invalid >/dev/null
  [ -f "$(plist)" ] || { fail "plist not written"; return; }
  plist_lint "$(plist)" || fail "plist is not valid"
  grep -A1 '<key>Weekday</key>' "$(plist)" | grep -q '<integer>1</integer>' || fail "not on Monday"
  grep -A1 '<key>Hour</key>' "$(plist)" | grep -q '<integer>8</integer>' || fail "not at 08:00"
  grep -q 'tools/usage-report/bin/usage-report.mjs' "$(plist)" || fail "does not run the report"
  grep -q '<string>--send</string>' "$(plist)" || fail "does not send"
  if grep -q 'me@example.invalid' "$(plist)"; then fail "recipient leaked into the plist"; fi
}

test_paths_with_xml_special_characters_produce_a_valid_plist() {
  export HOME="$WORK/R&D <home>"
  mkdir -p "$HOME"
  bash "$INSTALL" --to me@example.invalid >/dev/null
  plist_lint "$(plist)" || fail "plist invalid for a path containing & and <"
  grep -q 'R&amp;D &lt;home&gt;' "$(plist)" || fail "path not XML-escaped"
}

for t in $(declare -F | awk '{print $3}' | grep '^test_'); do run_test "$t"; done
if [ "$tests" -eq 0 ]; then echo "No tests discovered"; exit 1; fi
if [ "$failures" -ne 0 ]; then echo "$failures failure(s) across $tests tests"; exit 1; fi
echo "All $tests installer tests passed."
