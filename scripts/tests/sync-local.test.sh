#!/usr/bin/env bash
# Behaviour tests for scripts/sync-local.sh and scripts/install-local-sync.sh.
# Every test runs against a throwaway HOME and a throwaway git remote.
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
SYNC="$SCRIPT_DIR/sync-local.sh"
INSTALL="$SCRIPT_DIR/install-local-sync.sh"

# Hooks export GIT_DIR/GIT_INDEX_FILE; do not leak them into fixture repositories.
for git_variable in $(git rev-parse --local-env-vars); do unset "$git_variable"; done

mkdir -p "$SCRIPT_DIR/../.artifacts"
BASE_PATH="$PATH"
export REAL_GIT="$(command -v git)"
failures=0
tests=0

fail() { echo "  FAIL: $*"; failures=$((failures + 1)); }
# LaunchAgent plists are read with the portable plist tool, so these tests run on any OS.
PLIST_TOOL="$SCRIPT_DIR/tests/plist-tool.mjs"
plist_get() { node "$PLIST_TOOL" extract "$1" "$2"; }
plist_has() { node "$PLIST_TOOL" has "$1" "$2" 2>/dev/null; }
assert_link() { # path expected_target
  if [ ! -L "$1" ]; then fail "$1 is not a symlink"; return; fi
  [ "$(readlink "$1")" = "$2" ] || fail "$1 -> $(readlink "$1"), expected $2"
}

new_fixture() {
  WORK="$(mktemp -d "$SCRIPT_DIR/../.artifacts/sync-test.XXXXXX")"
  export PATH="$BASE_PATH"
  export HOME="$WORK/home"
  export CODEX_HOME="$HOME/.codex" CLAUDE_HOME="$HOME/.claude"
  mkdir -p "$HOME"
  git init -q --bare -b main "$WORK/remote.git"
  git clone -q "$WORK/remote.git" "$WORK/seed" 2>/dev/null
  (
    cd "$WORK/seed"
    git config user.email t@example.invalid && git config user.name t
    mkdir -p global-instructions skill-a skill-b not-a-skill
    echo "agents v1" > global-instructions/AGENTS.md
    echo "claude v1" > global-instructions/CLAUDE.md
    echo "---" > skill-a/SKILL.md
    echo "---" > skill-b/SKILL.md
    echo "x" > not-a-skill/README.md
    git add -A && git commit -qm init && git push -q origin main
  )
  git clone -q "$WORK/remote.git" "$WORK/clone"
  export SKILLS_REPO="$WORK/clone"
}

run_test() {
  tests=$((tests + 1))
  echo "- $1"
  new_fixture
  mock_sync_commands
  "$1"
  rm -rf "$WORK"
}

test_links_global_instruction_files() {
  bash "$SYNC" >/dev/null
  assert_link "$HOME/.codex/AGENTS.md" "$SKILLS_REPO/global-instructions/AGENTS.md"
  assert_link "$HOME/.claude/CLAUDE.md" "$SKILLS_REPO/global-instructions/CLAUDE.md"
}

test_evals_directory_is_not_linked_as_a_skill_in_either_host() {
  mkdir -p "$SKILLS_REPO/evals/skill-a"
  echo '{"task":"fixture","checklist":[]}' > "$SKILLS_REPO/evals/skill-a/case.json"
  bash "$SYNC" >/dev/null
  for agent_home in "$CODEX_HOME" "$CLAUDE_HOME"; do
    [ ! -e "$agent_home/skills/evals" ] || fail "evals linked as a skill"
    [ ! -L "$agent_home/skills/evals" ] || fail "evals symlink created"
    assert_link "$agent_home/skills/skill-a" "$SKILLS_REPO/skill-a"
  done
}

test_links_every_skill_for_claude_only() {
  bash "$SYNC" >/dev/null
  assert_link "$HOME/.claude/skills/skill-a" "$SKILLS_REPO/skill-a"
  assert_link "$HOME/.claude/skills/skill-b" "$SKILLS_REPO/skill-b"
  [ ! -e "$HOME/.claude/skills/not-a-skill" ] || fail "directory without SKILL.md was linked"
  [ ! -e "$HOME/.claude/skills/global-instructions" ] || fail "global-instructions was linked as a skill"
}

test_backs_up_existing_regular_file() {
  mkdir -p "$HOME/.codex"
  echo "hand written" > "$HOME/.codex/AGENTS.md"
  bash "$SYNC" >/dev/null
  assert_link "$HOME/.codex/AGENTS.md" "$SKILLS_REPO/global-instructions/AGENTS.md"
  # shellcheck disable=SC2012
  backup="$(ls "$HOME/.codex"/AGENTS.md.backup-* 2>/dev/null | head -1)"
  [ -n "$backup" ] && [ "$(cat "$backup")" = "hand written" ] || fail "original file was not backed up"
}

test_preserves_unmanaged_skill_entries_and_prunes_dangling_links() {
  mkdir -p "$HOME/.claude/skills/my-local-skill"
  ln -s "$SKILLS_REPO/removed-skill" "$HOME/.claude/skills/removed-skill"
  ln -s /somewhere/else "$HOME/.claude/skills/foreign-link"
  bash "$SYNC" >/dev/null
  [ -d "$HOME/.claude/skills/my-local-skill" ] || fail "unmanaged directory was removed"
  [ ! -L "$HOME/.claude/skills/removed-skill" ] || fail "dangling repo link was not pruned"
  [ -L "$HOME/.claude/skills/foreign-link" ] || fail "link outside the repo was removed"
}

test_pulls_new_commits_on_main() {
  (
    cd "$WORK/seed"
    mkdir -p skill-c && echo "---" > skill-c/SKILL.md
    echo "agents v2" > global-instructions/AGENTS.md
    git add -A && git commit -qm update && git push -q origin main
  )
  bash "$SYNC" >/dev/null
  [ "$(cat "$HOME/.codex/AGENTS.md")" = "agents v2" ] || fail "AGENTS.md was not updated from remote"
  assert_link "$HOME/.claude/skills/skill-c" "$SKILLS_REPO/skill-c"
}

test_does_not_pull_when_not_on_main() {
  git -C "$SKILLS_REPO" switch -q -c feature/x
  (
    cd "$WORK/seed"
    echo "agents v2" > global-instructions/AGENTS.md
    git commit -qam update && git push -q origin main
  )
  bash "$SYNC" >/dev/null 2>&1 || true
  [ "$(cat "$SKILLS_REPO/global-instructions/AGENTS.md")" = "agents v1" ] || fail "pulled while not on main"
}

test_reports_failure_when_fast_forward_is_impossible_but_still_links() {
  (
    cd "$SKILLS_REPO"
    git config user.email t@example.invalid && git config user.name t
    echo "local" > skill-a/local.md && git add -A && git commit -qm local
  )
  (
    cd "$WORK/seed"
    echo "remote" > skill-b/remote.md && git add -A && git commit -qm remote && git push -q origin main
  )
  if bash "$SYNC" >/dev/null 2>&1; then fail "diverged main should exit non-zero"; fi
  assert_link "$HOME/.codex/AGENTS.md" "$SKILLS_REPO/global-instructions/AGENTS.md"
}

test_is_idempotent() {
  bash "$SYNC" >/dev/null
  bash "$SYNC" >/dev/null
  for f in "$HOME/.codex"/*.backup-*; do [ -e "$f" ] && fail "second run created backup $f"; done
  assert_link "$HOME/.claude/skills/skill-a" "$SKILLS_REPO/skill-a"
}

test_installer_writes_launch_agent() {
  export LAUNCH_AGENTS_DIR="$WORK/LaunchAgents" SKIP_LAUNCHCTL=1
  bash "$INSTALL" >/dev/null
  plist="$LAUNCH_AGENTS_DIR/local.custom-skills.sync.plist"
  [ -f "$plist" ] || { fail "plist not written"; return; }
  grep -q "$SKILLS_REPO/scripts/sync-local.sh" "$plist" || fail "plist does not run sync-local.sh"
  grep -q "<key>StartCalendarInterval</key>" "$plist" || fail "plist has no monthly calendar schedule"
  grep -A1 "<key>Day</key>" "$plist" | grep -q "<integer>1</integer>" || fail "plist does not run on day 1 of the month"
  if grep -q "<key>StartInterval</key>" "$plist"; then fail "plist still polls on a fixed interval"; fi
  if grep -q "<key>RunAtLoad</key>" "$plist"; then fail "plist still runs at every login"; fi
  assert_link "$HOME/.codex/AGENTS.md" "$SKILLS_REPO/global-instructions/AGENTS.md"
  unset LAUNCH_AGENTS_DIR SKIP_LAUNCHCTL
}

# Codex review finding 1: a failed link must fail the sync and must not be logged as linked.
test_fails_and_does_not_claim_success_when_a_link_cannot_be_created() {
  mkdir -p "$HOME/.claude"
  chmod 500 "$HOME/.claude"
  local output rc=0
  output="$(bash "$SYNC" 2>&1)" || rc=$?
  chmod 700 "$HOME/.claude"
  [ "$rc" -ne 0 ] || fail "sync exited 0 although ~/.claude was not writable"
  if printf '%s\n' "$output" | grep -q "linked $HOME/.claude/CLAUDE.md"; then
    fail "log claims CLAUDE.md was linked although linking failed"
  fi
  printf '%s\n' "$output" | grep -q "ERROR" || fail "no ERROR line reported for the failed link"
}

# ~/.codex/skills is a real directory holding one link per skill, so Codex never sees
# the clone root or anything else inside it, such as .worktrees/.
test_links_each_codex_skill_and_never_the_clone_root() {
  mkdir -p "$SKILLS_REPO/.worktrees/feature-x/skill-z"
  echo "---" > "$SKILLS_REPO/.worktrees/feature-x/skill-z/SKILL.md"
  bash "$SYNC" >/dev/null
  [ -d "$HOME/.codex/skills" ] && [ ! -L "$HOME/.codex/skills" ] || fail "~/.codex/skills is not a real directory"
  assert_link "$HOME/.codex/skills/skill-a" "$SKILLS_REPO/skill-a"
  assert_link "$HOME/.codex/skills/skill-b" "$SKILLS_REPO/skill-b"
  [ ! -e "$HOME/.codex/skills/not-a-skill" ] || fail "directory without SKILL.md was linked for Codex"
  [ ! -e "$HOME/.codex/skills/skill-z" ] || fail "a skill inside .worktrees was linked for Codex"
  [ -z "$(find "$HOME/.codex/skills" -maxdepth 1 -type l -exec readlink {} \; | grep -E "^$SKILLS_REPO/?$|^$SKILLS_REPO/\.worktrees/")" ] \
    || fail "a Codex link points at the clone root or into .worktrees"
}

test_migrates_codex_skills_link_to_the_clone_and_keeps_codex_system_skills() {
  mkdir -p "$HOME/.codex" "$SKILLS_REPO/.system/imagegen"
  echo "system" > "$SKILLS_REPO/.system/imagegen/SKILL.md"
  ln -s "$SKILLS_REPO" "$HOME/.codex/skills"
  bash "$SYNC" >/dev/null
  [ -d "$HOME/.codex/skills" ] && [ ! -L "$HOME/.codex/skills" ] || fail "old clone link was not replaced by a directory"
  [ "$(cat "$HOME/.codex/skills/.system/imagegen/SKILL.md" 2>/dev/null)" = "system" ] || fail "Codex system skills were not moved into ~/.codex/skills"
  [ ! -e "$SKILLS_REPO/.system" ] || fail "Codex system skills were left inside the clone"
  assert_link "$HOME/.codex/skills/skill-a" "$SKILLS_REPO/skill-a"
}

test_replaces_codex_skills_link_pointing_elsewhere() {
  mkdir -p "$HOME/.codex"
  ln -s /somewhere/else "$HOME/.codex/skills"
  bash "$SYNC" >/dev/null
  [ -d "$HOME/.codex/skills" ] && [ ! -L "$HOME/.codex/skills" ] || fail "foreign link was not replaced by a directory"
  assert_link "$HOME/.codex/skills/skill-a" "$SKILLS_REPO/skill-a"
}

# Codex review (4011612): a foreign ~/.codex/skills link with content is never replaced.
test_leaves_non_empty_foreign_codex_skills_link_in_place_and_reports_it() {
  local foreign="$WORK/my-codex-skills" output rc=0
  mkdir -p "$foreign/my-skill" "$HOME/.codex"
  echo "mine" > "$foreign/my-skill/SKILL.md"
  ln -s "$foreign" "$HOME/.codex/skills"
  output="$(bash "$SYNC" 2>&1)" || rc=$?
  [ -L "$HOME/.codex/skills" ] && [ "$(readlink "$HOME/.codex/skills")" = "$foreign" ] || fail "foreign link with content was replaced"
  [ "$(cat "$foreign/my-skill/SKILL.md")" = "mine" ] || fail "foreign skill content changed"
  [ -z "$(find "$foreign" -maxdepth 1 -type l)" ] || fail "repo skills were linked into the foreign folder"
  [ "$rc" -ne 0 ] || fail "a kept foreign link was not reported through a non-zero exit"
  printf '%s\n' "$output" | grep -q "ERROR.*$foreign" || fail "the error does not name the foreign folder"
  assert_link "$HOME/.claude/skills/skill-a" "$SKILLS_REPO/skill-a"
}

# Codex review (2e0aa03): a failed migration restores the old link; unlistable folders are kept.
test_restores_old_codex_skills_link_when_directory_creation_fails() {
  local output rc=0
  mkdir -p "$HOME/.codex"
  ln -s "$SKILLS_REPO" "$HOME/.codex/skills"
  output="$(FAIL_CODEX_MKDIR=1 bash "$SYNC" 2>&1)" || rc=$?
  assert_link "$HOME/.codex/skills" "$SKILLS_REPO"
  [ "$rc" -ne 0 ] || fail "a failed migration was not reported through a non-zero exit"
  printf '%s\n' "$output" | grep -q "ERROR.*restored" || fail "the error does not say the old link was restored"
}

test_leaves_unlistable_foreign_codex_skills_link_in_place() {
  local foreign="$WORK/locked-codex-skills" rc=0
  mkdir -p "$foreign/my-skill" "$HOME/.codex"
  ln -s "$foreign" "$HOME/.codex/skills"
  chmod 000 "$foreign"
  bash "$SYNC" >/dev/null 2>&1 || rc=$?
  chmod 755 "$foreign"
  [ -L "$HOME/.codex/skills" ] && [ "$(readlink "$HOME/.codex/skills")" = "$foreign" ] || fail "an unlistable foreign link was replaced"
  [ -d "$foreign/my-skill" ] || fail "the foreign folder content changed"
  [ "$rc" -ne 0 ] || fail "an unlistable foreign link was not reported"
}

test_replaces_empty_foreign_codex_skills_link() {
  local foreign="$WORK/empty-codex-skills"
  mkdir -p "$foreign" "$HOME/.codex"
  ln -s "$foreign" "$HOME/.codex/skills"
  bash "$SYNC" >/dev/null || fail "replacing an empty foreign link failed"
  [ -d "$HOME/.codex/skills" ] && [ ! -L "$HOME/.codex/skills" ] || fail "empty foreign link was not replaced by a directory"
  [ -d "$foreign" ] || fail "the empty foreign folder was removed"
  assert_link "$HOME/.codex/skills/skill-a" "$SKILLS_REPO/skill-a"
}

test_preserves_unmanaged_codex_entries_reports_conflicts_and_prunes_dangling_links() {
  mkdir -p "$HOME/.codex/skills/my-local-skill" "$HOME/.codex/skills/skill-a"
  echo "mine" > "$HOME/.codex/skills/skill-a/SKILL.md"
  ln -s "$SKILLS_REPO/removed-skill" "$HOME/.codex/skills/removed-skill"
  local output rc=0
  output="$(bash "$SYNC" 2>&1)" || rc=$?
  [ -d "$HOME/.codex/skills/my-local-skill" ] || fail "unmanaged Codex directory was removed"
  [ "$(cat "$HOME/.codex/skills/skill-a/SKILL.md")" = "mine" ] || fail "conflicting Codex directory was changed"
  [ "$rc" -ne 0 ] && printf '%s\n' "$output" | grep -q "skill-a" || fail "Codex conflict was not reported"
  [ ! -L "$HOME/.codex/skills/removed-skill" ] || fail "dangling Codex link was not pruned"
  assert_link "$HOME/.codex/skills/skill-b" "$SKILLS_REPO/skill-b"
}

# Codex review finding 3: an unmanaged directory with a repo skill's name is left alone and reported.
test_leaves_conflicting_skill_directory_in_place_and_reports_it() {
  mkdir -p "$HOME/.claude/skills/skill-a"
  echo "mine" > "$HOME/.claude/skills/skill-a/SKILL.md"
  local output rc=0
  output="$(bash "$SYNC" 2>&1)" || rc=$?
  [ -d "$HOME/.claude/skills/skill-a" ] && [ ! -L "$HOME/.claude/skills/skill-a" ] \
    || fail "conflicting directory was replaced"
  [ "$(cat "$HOME/.claude/skills/skill-a/SKILL.md")" = "mine" ] || fail "conflicting directory content changed"
  [ -z "$(find "$HOME/.claude/skills" -maxdepth 1 -name 'skill-a.backup-*')" ] || fail "conflicting directory was moved aside"
  [ "$rc" -ne 0 ] || fail "conflict was not reported through a non-zero exit"
  printf '%s\n' "$output" | grep -q "skill-a" || fail "conflict message does not name the skill"
  assert_link "$HOME/.claude/skills/skill-b" "$SKILLS_REPO/skill-b"
}

# Codex review (second pass): the installer must not hide a failed first sync.
test_installer_exits_non_zero_when_initial_sync_fails_but_still_installs_agent() {
  export LAUNCH_AGENTS_DIR="$WORK/LaunchAgents" SKIP_LAUNCHCTL=1
  mkdir -p "$HOME/.claude/skills/skill-a"   # a conflict makes the first sync fail
  local rc=0
  bash "$INSTALL" >/dev/null 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "installer exited 0 although the initial sync failed"
  [ -f "$LAUNCH_AGENTS_DIR/local.custom-skills.sync.plist" ] || fail "LaunchAgent not installed after a failed first sync"
  unset LAUNCH_AGENTS_DIR SKIP_LAUNCHCTL
}


mock_sync_commands() {
  mkdir -p "$WORK/bin"
  export FETCH_COUNT="$WORK/fetch-count" SLEEP_LOG="$WORK/sleep-log" NOTICE_LOG="$WORK/notice-log"
  echo 0 > "$FETCH_COUNT"
  : > "$SLEEP_LOG"
  : > "$NOTICE_LOG"
  cat > "$WORK/bin/git" <<'SH'
#!/bin/bash
case " $* " in
  *" fetch "*)
    count=$(cat "$FETCH_COUNT"); count=$((count + 1)); echo "$count" > "$FETCH_COUNT"
    if [ "$count" -le "$FAIL_FETCHES" ]; then exit 128; fi
    ;;
esac
exec "$REAL_GIT" "$@"
SH
  cat > "$WORK/bin/mkdir" <<'SH'
#!/bin/bash
# FAIL_CODEX_MKDIR=1 makes only the creation of ~/.codex/skills fail.
if [ "${FAIL_CODEX_MKDIR:-0}" = 1 ]; then
  for arg in "$@"; do case "$arg" in */.codex/skills) exit 1;; esac; done
fi
exec /bin/mkdir "$@"
SH
  cat > "$WORK/bin/sleep" <<'SH'
#!/bin/bash
printf '%s\n' "$*" >> "$SLEEP_LOG"
SH
  cat > "$WORK/bin/osascript" <<'SH'
#!/bin/bash
printf '%s\n' "$*" >> "$NOTICE_LOG"
exit "$NOTICE_RC"
SH
  # Fake Codex and Claude CLIs: plugin state lives in files under $PLUGIN_STATE, every call is logged.
  export PLUGIN_STATE="$WORK/plugin-state" CODEX_CALLS="$WORK/codex-calls" CLAUDE_CALLS="$WORK/claude-calls" FAKE_PLUGIN=security-and-compliance FAKE_FAIL=none FAKE_LIST_FAILS_AFTER_UPDATE=0 FAKE_BAD_JSON=0
  mkdir -p "$PLUGIN_STATE"; : > "$CODEX_CALLS"; : > "$CLAUDE_CALLS"
  cat > "$WORK/bin/codex" <<'SH'
#!/bin/bash
printf '%s\n' "$*" >> "$CODEX_CALLS"
st="$PLUGIN_STATE"; config="$CODEX_HOME/config.toml"
case "$*" in *"$FAKE_FAIL"*) exit 1;; esac
case "$1 $2" in "plugin list") [ "$FAKE_LIST_FAILS_AFTER_UPDATE" = 1 ] && [ -f "$st/codex-updated" ] && exit 1;; esac
case "$1 $2 $3" in
  "plugin list "*)
    if [ -f "$st/codex-configured" ] && [ -s "$st/codex-installed" ]; then
      printf '{"installed":[{"name":"%s","version":"%s"}],"available":[]}\n' "$FAKE_PLUGIN" "$(cat "$st/codex-installed")"
    elif [ -f "$st/codex-configured" ] && [ -s "$st/codex-snapshot" ] && [ "$5" = --available ]; then
      printf '{"installed":[],"available":[{"name":"%s","version":"%s","installed":false}]}\n' "$FAKE_PLUGIN" "$(cat "$st/codex-snapshot")"
    else echo '{"installed":[],"available":[]}'; fi ;;
  "plugin marketplace list") echo "MARKETPLACE ROOT"; [ -f "$st/codex-configured" ] && echo "tinyrobot-plugins /x" || true ;;
  "plugin marketplace add") touch "$st/codex-configured" ;;
  "plugin marketplace upgrade") [ -f "$st/codex-configured" ] || exit 1; cp "$st/offered" "$st/codex-snapshot" ;;
  "plugin add "*) [ -f "$st/codex-snapshot" ] || exit 1; cp "$st/codex-snapshot" "$st/codex-installed"; touch "$st/codex-updated"
    grep -qF "[plugins.\"$3\"]" "$config" 2>/dev/null || printf '[plugins."%s"]\nenabled = true\n' "$3" >> "$config" ;;
  "plugin remove "*) grep -vF "[plugins.\"$3\"]" "$config" > "$config.new"; mv "$config.new" "$config" ;;
esac
SH
  cat > "$WORK/bin/claude" <<'SH'
#!/bin/bash
printf '%s\n' "$*" >> "$CLAUDE_CALLS"
st="$PLUGIN_STATE"
case "$*" in *"$FAKE_FAIL"*) exit 1;; esac
case "$1 $2" in "plugin list")
  [ "$FAKE_LIST_FAILS_AFTER_UPDATE" = 1 ] && [ -f "$st/claude-updated" ] && exit 1
  [ "$FAKE_BAD_JSON" = 2 ] && { echo "Plugins: see claude.ai"; exit 0; }
  [ "$FAKE_BAD_JSON" = 1 ] && { printf "Plugins:\n  %s@tinyrobot-plugins %s\n" "$FAKE_PLUGIN" "$(cat "$st/claude-installed")"; exit 0; };;
esac
case "$1 $2 $3" in
  "plugin list "*)
    if [ -s "$st/claude-installed" ]; then printf '[{"id":"other@x","version":"1.0.0"},{"id":"%s@tinyrobot-plugins","version":"%s"}]\n' "$FAKE_PLUGIN" "$(cat "$st/claude-installed")"
    else echo '[{"id":"other@x","version":"1.0.0"}]'; fi ;;
  "plugin marketplace update") cp "$st/offered" "$st/claude-snapshot" ;;
  "plugin update "*) cp "$st/claude-snapshot" "$st/claude-installed"; touch "$st/claude-updated" ;;
esac
SH
  chmod +x "$WORK/bin/"*
  export PATH="$WORK/bin:$BASE_PATH" FAIL_FETCHES=0 NOTICE_RC=0
}

test_retries_transient_fetch_failure_without_notification() {
  export FAIL_FETCHES=2
  local rc=0
  bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  [ "$rc" -eq 0 ] || fail "transient fetch failure did not recover"
  [ "$(cat "$FETCH_COUNT")" -eq 3 ] || fail "expected three fetch attempts"
  [ "$(wc -l < "$SLEEP_LOG" 2>/dev/null || echo 0)" -eq 2 ] || fail "expected two retry delays"
  [ ! -s "$NOTICE_LOG" ] || fail "successful recovery notified failure"
}

test_exhausted_fetch_retries_notify_once_and_still_link() {
  export FAIL_FETCHES=99
  local rc=0
  bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "failed fetch returned success"
  [ "$(cat "$FETCH_COUNT")" -eq 3 ] || fail "fetch retries were not bounded at three"
  [ "$(cat "$SLEEP_LOG")" = "$(printf '30\n30')" ] || fail "expected two 30-second delays"
  [ "$(wc -l < "$NOTICE_LOG" 2>/dev/null || echo 0)" -eq 1 ] || fail "expected one failure notification"
  assert_link "$HOME/.codex/AGENTS.md" "$SKILLS_REPO/global-instructions/AGENTS.md"
}

test_notification_failure_preserves_sync_failure_and_logs_warning() {
  export NOTICE_RC=1
  mkdir -p "$HOME/.claude/skills/skill-a"
  local rc=0
  bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "notification failure masked sync failure"
  grep -q 'notification could not be delivered' "$WORK/output" || fail "notification failure was not logged"
  [ "$(cat "$FETCH_COUNT")" -eq 1 ] || fail "link failure retried fetch"
  [ ! -s "$SLEEP_LOG" ] || fail "successful fetch slept"
}


test_failed_codex_link_removal_never_writes_or_prunes_old_target() {
  mkdir -p "$CODEX_HOME" "$WORK/foreign"
  ln -s "$WORK/foreign" "$CODEX_HOME/skills"
  ln -s "$SKILLS_REPO/removed" "$WORK/foreign/removed"
  cat > "$WORK/bin/rm" <<'SH'
#!/bin/bash
if [ "$1" = "$CODEX_HOME/skills" ]; then exit 1; fi
exec /bin/rm "$@"
SH
  chmod +x "$WORK/bin/rm"
  if bash "$SYNC" > "$WORK/output" 2>&1; then fail "failed migration succeeded"; fi
  assert_link "$CODEX_HOME/skills" "$WORK/foreign"
  [ -L "$WORK/foreign/removed" ] || fail "old target was pruned"
  [ ! -e "$WORK/foreign/skill-a" ] || fail "old target was written"
  assert_link "$CLAUDE_HOME/skills/skill-a" "$SKILLS_REPO/skill-a"
}

test_migrates_relative_and_aliased_clone_links() {
  mkdir -p "$CODEX_HOME" "$SKILLS_REPO/.system/imagegen"
  echo system > "$SKILLS_REPO/.system/imagegen/SKILL.md"
  ln -s ../../clone "$CODEX_HOME/skills"
  bash "$SYNC" >/dev/null
  [ -f "$CODEX_HOME/skills/.system/imagegen/SKILL.md" ] || fail "relative clone target lost system skills"
  rm -rf "$CODEX_HOME/skills"
  mkdir -p "$SKILLS_REPO/.system/imagegen"
  echo system > "$SKILLS_REPO/.system/imagegen/SKILL.md"
  ln -s "$SKILLS_REPO" "$WORK/alias"
  ln -s "$WORK/alias" "$CODEX_HOME/skills"
  bash "$SYNC" >/dev/null
  [ -f "$CODEX_HOME/skills/.system/imagegen/SKILL.md" ] || fail "aliased clone target lost system skills"
}

# --- Sync after merge: --on-merge polls origin/main every 15 minutes -------------------------
stamp_file() { echo "$SKILLS_REPO/.git/custom-skills-last-fetch"; }

test_poll_mode_links_a_skill_merged_to_main() {
  bash "$SYNC" >/dev/null 2>&1
  (cd "$WORK/seed" && mkdir -p skill-new && echo "---" > skill-new/SKILL.md && echo "agents v2" > global-instructions/AGENTS.md && git add -A && git commit -qm merge && git push -q origin main)
  CUSTOM_SKILLS_SYNC_MODE=poll bash "$SYNC" > "$WORK/output" 2>&1 || fail "poll sync failed after a merge"
  assert_link "$HOME/.codex/skills/skill-new" "$SKILLS_REPO/skill-new"
  assert_link "$HOME/.claude/skills/skill-new" "$SKILLS_REPO/skill-new"
  [ "$(cat "$HOME/.codex/AGENTS.md")" = "agents v2" ] || fail "AGENTS.md change on main was not picked up"
  grep -q "clone updated" "$WORK/output" || fail "the update was not logged"
}

test_poll_mode_is_silent_when_main_has_not_moved() {
  bash "$SYNC" >/dev/null 2>&1
  CUSTOM_SKILLS_SYNC_MODE=poll bash "$SYNC" > "$WORK/output" 2>&1 || fail "unchanged poll sync failed"
  [ ! -s "$WORK/output" ] || { fail "an unchanged poll run wrote to the log:"; cat "$WORK/output"; }
}

test_poll_mode_fetches_once_and_stays_quiet_when_recently_successful() {
  bash "$SYNC" >/dev/null 2>&1
  [ -f "$(stamp_file)" ] || fail "a successful fetch was not recorded"
  echo 0 > "$FETCH_COUNT"; export FAIL_FETCHES=99
  local rc=0
  CUSTOM_SKILLS_SYNC_MODE=poll bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  [ "$(cat "$FETCH_COUNT")" -eq 1 ] || fail "poll mode retried the fetch"
  [ ! -s "$SLEEP_LOG" ] || fail "poll mode slept between fetches"
  [ ! -s "$NOTICE_LOG" ] || fail "an offline poll notified although the last fetch was recent"
  [ "$rc" -eq 0 ] || fail "a recently successful poll reported failure while offline"
  grep -q "fetch from origin failed" "$WORK/output" || fail "the failed fetch was not logged"
  assert_link "$HOME/.codex/AGENTS.md" "$SKILLS_REPO/global-instructions/AGENTS.md"
}

test_poll_mode_notifies_once_no_fetch_has_succeeded_for_a_day() {
  bash "$SYNC" >/dev/null 2>&1
  touch -t 202001010000 "$(stamp_file)"
  export FAIL_FETCHES=99
  local rc=0
  CUSTOM_SKILLS_SYNC_MODE=poll bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "a day without a successful fetch was not reported"
  [ "$(wc -l < "$NOTICE_LOG")" -eq 1 ] || fail "expected one notification after a day without a fetch"
  grep -q "ERROR.*24 hours" "$WORK/output" || fail "the error does not say how long fetching has failed"
}

# Codex review (b68ae72): a long outage must not notify on every 15-minute run.
test_poll_mode_notifies_at_most_once_a_day_while_offline() {
  bash "$SYNC" >/dev/null 2>&1
  touch -t 202001010000 "$(stamp_file)"
  export FAIL_FETCHES=99
  local run rc
  for run in 1 2 3; do CUSTOM_SKILLS_SYNC_MODE=poll bash "$SYNC" >> "$WORK/output" 2>&1 || true; done
  [ "$(wc -l < "$NOTICE_LOG")" -eq 1 ] || fail "expected one notification over three offline runs, got $(wc -l < "$NOTICE_LOG")"
  grep -q "already reported" "$WORK/output" || fail "repeat offline runs do not say the outage was already reported"
  touch -t 202001010000 "$SKILLS_REPO/.git/custom-skills-offline-notified"
  CUSTOM_SKILLS_SYNC_MODE=poll bash "$SYNC" >/dev/null 2>&1 || true
  [ "$(wc -l < "$NOTICE_LOG")" -eq 2 ] || fail "a day-old outage report was not repeated"
  export FAIL_FETCHES=0
  CUSTOM_SKILLS_SYNC_MODE=poll bash "$SYNC" >/dev/null 2>&1 || fail "poll failed after reconnecting"
  [ ! -e "$SKILLS_REPO/.git/custom-skills-offline-notified" ] || fail "a successful fetch did not clear the outage report"
}

test_installer_on_merge_polls_every_15_minutes_and_at_login() {
  export LAUNCH_AGENTS_DIR="$WORK/LaunchAgents" SKIP_LAUNCHCTL=1
  bash "$INSTALL" --on-merge >/dev/null 2>&1 || fail "on-merge install failed"
  local plist="$LAUNCH_AGENTS_DIR/local.custom-skills.sync.plist"
  [ "$(plist_get StartInterval "$plist")" = 900 ] || fail "on-merge agent does not run every 900 seconds"
  [ "$(plist_get RunAtLoad "$plist")" = true ] || fail "on-merge agent does not run at login"
  [ "$(plist_get EnvironmentVariables.CUSTOM_SKILLS_SYNC_MODE "$plist")" = poll ] || fail "on-merge agent does not use poll mode"
  ! plist_has StartCalendarInterval "$plist" || fail "on-merge agent still has a monthly calendar"
  unset LAUNCH_AGENTS_DIR SKIP_LAUNCHCTL
}

# Simon (2026-12-09): his Mac syncs once a week, Monday 09:00, and at login.
test_installer_weekly_runs_monday_at_nine_and_at_login() {
  export LAUNCH_AGENTS_DIR="$WORK/LaunchAgents" SKIP_LAUNCHCTL=1
  bash "$INSTALL" --weekly >/dev/null 2>&1 || fail "weekly install failed"
  local plist="$LAUNCH_AGENTS_DIR/local.custom-skills.sync.plist"
  [ "$(plist_get StartCalendarInterval.Weekday "$plist")" = 1 ] || fail "weekly agent does not run on Monday"
  [ "$(plist_get StartCalendarInterval.Hour "$plist")" = 9 ] || fail "weekly agent does not run at 09:00"
  [ "$(plist_get StartCalendarInterval.Minute "$plist")" = 0 ] || fail "weekly agent does not run on the hour"
  ! plist_has StartCalendarInterval.Day "$plist" || fail "weekly agent is pinned to a day of the month"
  [ "$(plist_get RunAtLoad "$plist")" = true ] || fail "weekly agent does not run at login"
  ! plist_has StartInterval "$plist" || fail "weekly agent still polls"
  ! plist_has EnvironmentVariables.CUSTOM_SKILLS_SYNC_MODE "$plist" || fail "weekly agent uses quiet poll mode"
  local rc=0; bash "$INSTALL" --weekly --on-merge >/dev/null 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "contradictory schedule options were accepted"
  unset LAUNCH_AGENTS_DIR SKIP_LAUNCHCTL
}

test_installer_default_stays_monthly_for_remote_users() {
  export LAUNCH_AGENTS_DIR="$WORK/LaunchAgents" SKIP_LAUNCHCTL=1
  bash "$INSTALL" >/dev/null 2>&1 || fail "default install failed"
  local plist="$LAUNCH_AGENTS_DIR/local.custom-skills.sync.plist"
  [ "$(plist_get StartCalendarInterval.Day "$plist")" = 1 ] || fail "default agent is not monthly"
  ! plist_has StartInterval "$plist" || fail "default agent polls"
  ! plist_has EnvironmentVariables.CUSTOM_SKILLS_SYNC_MODE "$plist" || fail "default agent uses poll mode"
  local rc=0; bash "$INSTALL" --bogus >/dev/null 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "an unknown installer option was accepted"
  # Codex review (cf87d75): contradictory schedules must not depend on argument order.
  for args in "--on-merge --monthly" "--monthly --on-merge" "--on-merge --on-merge"; do
    rc=0; rm -f "$plist"
    bash "$INSTALL" $args >/dev/null 2>&1 || rc=$?
    [ "$rc" -eq 2 ] || fail "installer accepted two schedule options: $args"
    [ ! -f "$plist" ] || fail "installer wrote a LaunchAgent for: $args"
  done
  unset LAUNCH_AGENTS_DIR SKIP_LAUNCHCTL
}

# Simon (2026-12-09): plugins installed on this machine follow the version custom-skills main declares.
merge_plugin_version() { # version: commit plugins/security-and-compliance/plugin.json to main
  (cd "$WORK/seed" && mkdir -p plugins/security-and-compliance && printf '{\n  "name": "security-and-compliance",\n  "version": "%s"\n}\n' "$1" > plugins/security-and-compliance/plugin.json && git add -A && git commit -qm "plugin $1" && git push -q origin main)
}
codex_has_plugin() { mkdir -p "$CODEX_HOME"; printf '[plugins."security-and-compliance@%s"]\nenabled = true\n' "$1" >> "$CODEX_HOME/config.toml"; }

test_plugins_that_are_not_installed_are_left_alone() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"
  bash "$SYNC" > "$WORK/output" 2>&1 || fail "sync failed"
  grep -qE "plugin (add|marketplace)" "$CODEX_CALLS" && fail "Codex plugin was installed although it was not installed before"
  grep -qE "plugin (install|update|marketplace)" "$CLAUDE_CALLS" && fail "Claude plugin was installed although it was not installed before"
  grep -qE "(Codex|Claude) plugin" "$WORK/output" && { fail "nothing to refresh, but plugins were logged:"; cat "$WORK/output"; }
  return 0
}

test_codex_plugin_from_a_retired_marketplace_moves_to_the_plugins_marketplace_at_main_version() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"; codex_has_plugin tinyrobot-security-compliance
  bash "$SYNC" > "$WORK/output" 2>&1 || { fail "sync failed"; cat "$WORK/output"; }
  grep -qx "plugin marketplace add tinyrobotcompany/plugins" "$CODEX_CALLS" || fail "the plugins marketplace was not added to Codex"
  grep -qx "plugin marketplace upgrade tinyrobot-plugins" "$CODEX_CALLS" || fail "the Codex marketplace was not refreshed"
  grep -qx "plugin add security-and-compliance@tinyrobot-plugins" "$CODEX_CALLS" || fail "the plugin was not installed from the plugins marketplace"
  grep -qx "plugin remove security-and-compliance@tinyrobot-security-compliance" "$CODEX_CALLS" || fail "the retired install was not removed"
  [ "$(cat "$PLUGIN_STATE/codex-installed")" = 0.2.0 ] || fail "Codex plugin is not at the version on main"
  grep -q "Codex plugin security-and-compliance updated to 0.2.0" "$WORK/output" || fail "the update was not logged"
}

test_codex_plugin_from_a_retired_marketplace_waits_until_the_plugins_marketplace_offers_main_version() {
  merge_plugin_version 0.2.0; echo 0.1.0 > "$PLUGIN_STATE/offered"; codex_has_plugin tinyrobot-security-compliance
  CUSTOM_SKILLS_SYNC_MODE=poll bash "$SYNC" > "$WORK/output" 2>&1 || { fail "sync failed while waiting"; cat "$WORK/output"; }
  ! grep -q "^plugin add " "$CODEX_CALLS" || fail "a stale copy was installed before the marketplace offered the version on main"
  ! grep -q "^plugin remove " "$CODEX_CALLS" || fail "the retired install was removed before its replacement was confirmed"
  ! grep -qE "(Codex|Claude) plugin" "$WORK/output" || { fail "a poll logged while waiting for the marketplace:"; cat "$WORK/output"; }
  echo 0.2.0 > "$PLUGIN_STATE/offered"   # the plugins PR merged
  bash "$SYNC" > "$WORK/output" 2>&1 || { fail "sync failed once the version was offered"; cat "$WORK/output"; }
  [ "$(cat "$PLUGIN_STATE/codex-installed")" = 0.2.0 ] || fail "Codex plugin did not move once the marketplace offered the version on main"
  grep -qx "plugin remove security-and-compliance@tinyrobot-security-compliance" "$CODEX_CALLS" || fail "the retired install was not removed"
}

test_codex_plugin_already_at_main_version_is_not_touched_and_a_poll_stays_silent() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"; codex_has_plugin tinyrobot-plugins
  touch "$PLUGIN_STATE/codex-configured"; echo 0.2.0 > "$PLUGIN_STATE/codex-installed"
  bash "$SYNC" >/dev/null 2>&1; : > "$CODEX_CALLS"
  CUSTOM_SKILLS_SYNC_MODE=poll bash "$SYNC" > "$WORK/output" 2>&1 || fail "poll sync failed"
  [ ! -s "$WORK/output" ] || { fail "an up-to-date poll wrote to the log:"; cat "$WORK/output"; }
  grep -qE "plugin (add|marketplace (add|upgrade))" "$CODEX_CALLS" && fail "an up-to-date plugin was refreshed"
  return 0
}

test_poll_waits_quietly_until_the_marketplace_offers_the_main_version() {
  merge_plugin_version 0.1.0; echo 0.1.0 > "$PLUGIN_STATE/offered"; codex_has_plugin tinyrobot-plugins
  touch "$PLUGIN_STATE/codex-configured"; echo 0.1.0 > "$PLUGIN_STATE/codex-installed"
  bash "$SYNC" >/dev/null 2>&1
  merge_plugin_version 0.2.0   # merged in custom-skills; the plugins PR has not merged yet
  local rc=0
  CUSTOM_SKILLS_SYNC_MODE=poll bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  [ "$rc" -eq 0 ] || fail "waiting for the marketplace was reported as a failure"
  grep -qE "(Codex|Claude) plugin" "$WORK/output" && fail "a poll logged while waiting for the marketplace"
  [ ! -s "$NOTICE_LOG" ] || fail "waiting for the marketplace notified"
  echo 0.2.0 > "$PLUGIN_STATE/offered"   # the plugins PR merged
  CUSTOM_SKILLS_SYNC_MODE=poll bash "$SYNC" > "$WORK/output" 2>&1 || fail "poll sync failed"
  [ "$(cat "$PLUGIN_STATE/codex-installed")" = 0.2.0 ] || fail "Codex plugin did not follow once the marketplace offered it"
  grep -q "Codex plugin security-and-compliance updated to 0.2.0" "$WORK/output" || fail "the update was not logged"
}

test_installed_claude_plugin_is_updated_to_main_version() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"; echo 0.1.0 > "$PLUGIN_STATE/claude-installed"
  bash "$SYNC" > "$WORK/output" 2>&1 || { fail "sync failed"; cat "$WORK/output"; }
  grep -qx "plugin marketplace update tinyrobot-plugins" "$CLAUDE_CALLS" || fail "the Claude marketplace was not refreshed"
  grep -qx "plugin update security-and-compliance@tinyrobot-plugins" "$CLAUDE_CALLS" || fail "the Claude plugin was not updated"
  [ "$(cat "$PLUGIN_STATE/claude-installed")" = 0.2.0 ] || fail "Claude plugin is not at the version on main"
  grep -q "Claude plugin security-and-compliance@tinyrobot-plugins updated to 0.2.0" "$WORK/output" || fail "the update was not logged"
  grep -q "plugin install" "$CLAUDE_CALLS" && fail "the sync installed a plugin in Claude"
  return 0
}

test_failed_plugin_refresh_is_reported_and_skills_are_still_linked() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"; codex_has_plugin tinyrobot-plugins
  touch "$PLUGIN_STATE/codex-configured"; echo 0.1.0 > "$PLUGIN_STATE/codex-installed"
  export FAKE_FAIL="marketplace upgrade"
  local rc=0; bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  [ "$rc" -ne 0 ] || fail "a failed plugin refresh was not reported"
  grep -q "ERROR: .*Codex plugin security-and-compliance" "$WORK/output" || fail "the failure was not logged"
  [ -s "$NOTICE_LOG" ] || fail "a failed plugin refresh did not notify"
  assert_link "$HOME/.claude/skills/skill-a" "$SKILLS_REPO/skill-a"
}

assert_plugin_error() { # rc pattern: the run failed, logged the pattern as an ERROR and notified
  [ "$1" -ne 0 ] || fail "a plugin failure exited zero"
  grep -q "ERROR: .*$2" "$WORK/output" || { fail "no ERROR matching '$2':"; cat "$WORK/output"; }
  [ -s "$NOTICE_LOG" ] || fail "a plugin failure did not notify"
}

path_without() { # tool: a PATH with every tool of the test PATH (fakes first) except that one
  local IFS=: dir tool bin="$WORK/without-$1"
  mkdir -p "$bin"
  for dir in "$WORK/bin" $BASE_PATH; do
    for tool in "$dir"/*; do
      if [ -x "$tool" ] && [ "${tool##*/}" != "$1" ] && [ ! -e "$bin/${tool##*/}" ]; then ln -s "$tool" "$bin/${tool##*/}"; fi
    done
  done
  echo "$bin"
}

test_missing_jq_does_not_fail_a_sync_when_no_plugin_is_installed() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"
  local rc=0; PATH="$(path_without jq)" bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  [ "$rc" -eq 0 ] || { fail "a sync with no plugin installed failed without jq:"; cat "$WORK/output"; }
  ! grep -q ERROR "$WORK/output" || fail "a sync with no plugin installed logged an error without jq"
}

test_missing_jq_is_an_error_when_a_plugin_is_installed() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"; echo 0.1.0 > "$PLUGIN_STATE/claude-installed"
  local rc=0; PATH="$(path_without jq)" bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  assert_plugin_error "$rc" "jq is required"
}

test_codex_plugin_installed_without_the_codex_cli_is_an_error() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"; codex_has_plugin tinyrobot-plugins
  local rc=0; PATH="$(path_without codex)" bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  assert_plugin_error "$rc" "Codex plugin security-and-compliance"
}

test_failed_codex_plugin_list_is_an_error() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"; codex_has_plugin tinyrobot-plugins
  touch "$PLUGIN_STATE/codex-configured"; echo 0.1.0 > "$PLUGIN_STATE/codex-installed"
  export FAKE_FAIL="plugin list --marketplace"
  local rc=0; bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  assert_plugin_error "$rc" "Codex plugin security-and-compliance"
}

test_failed_codex_check_after_install_is_an_error() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"; codex_has_plugin tinyrobot-plugins
  touch "$PLUGIN_STATE/codex-configured"; echo 0.1.0 > "$PLUGIN_STATE/codex-installed"
  export FAKE_LIST_FAILS_AFTER_UPDATE=1
  local rc=0; bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  assert_plugin_error "$rc" "Codex plugin security-and-compliance"
}

test_failed_claude_plugin_list_is_an_error() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"; echo 0.1.0 > "$PLUGIN_STATE/claude-installed"
  export FAKE_FAIL="plugin list --json"
  local rc=0; bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  assert_plugin_error "$rc" "Claude plugins"
}

test_unreadable_claude_plugin_list_is_an_error() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"; echo 0.1.0 > "$PLUGIN_STATE/claude-installed"
  export FAKE_BAD_JSON=1
  local rc=0; bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  assert_plugin_error "$rc" "Claude plugin"
}

test_unreadable_claude_plugin_list_that_names_no_plugin_is_an_error() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"; echo 0.1.0 > "$PLUGIN_STATE/claude-installed"
  export FAKE_BAD_JSON=2
  local rc=0; bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  assert_plugin_error "$rc" "Claude"
}

test_failed_claude_check_after_update_is_an_error() {
  merge_plugin_version 0.2.0; echo 0.2.0 > "$PLUGIN_STATE/offered"; echo 0.1.0 > "$PLUGIN_STATE/claude-installed"
  export FAKE_LIST_FAILS_AFTER_UPDATE=1
  local rc=0; bash "$SYNC" > "$WORK/output" 2>&1 || rc=$?
  assert_plugin_error "$rc" "Claude plugin security-and-compliance@tinyrobot-plugins"
}

for t in $(declare -F | awk '{print $3}' | grep '^test_'); do run_test "$t"; done

if [ "$tests" -eq 0 ]; then echo "No tests discovered"; exit 1; fi
if [ "$failures" -ne 0 ]; then echo "$failures failure(s) across $tests tests"; exit 1; fi
echo "All $tests sync tests passed."
