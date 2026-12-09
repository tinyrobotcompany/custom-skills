#!/usr/bin/env bash
# Keep this machine's Codex and Claude configuration in step with this repository.
#
# 1. Fast-forwards the local clone to origin/main (only when it is on main).
# 2. Makes ~/.codex/skills a real directory. An older install that linked it to the whole
#    clone (or elsewhere) is migrated, and Codex's own .system skills are moved out of the
#    clone into it. Codex never sees the clone root, so nothing else in the clone, such as
#    worktrees under .worktrees/, can be loaded as a skill.
# 3. Links ~/.codex/AGENTS.md and ~/.claude/CLAUDE.md to global-instructions/. An existing
#    regular file is backed up first.
# 4. Links every skill (top-level directory containing SKILL.md) into ~/.codex/skills/ and
#    ~/.claude/skills/, and prunes links to skills that no longer exist. A real directory with the same name
#    as a repo skill is never moved or replaced; it is reported as a conflict.
# 5. Keeps every plugin of plugins/*/plugin.json that is already installed in Codex or Claude
#    at the version main declares, from the tinyrobotcompany/plugins marketplace. Codex
#    installs from another (retired) marketplace are moved there. Plugins that are not
#    installed are never installed. Until the marketplace offers main's version (its update
#    PR merges after this clone moves), each run retries quietly.
#
# CUSTOM_SKILLS_SYNC_MODE=poll (set by "install-local-sync.sh --on-merge", which runs this every
# 15 minutes) makes one fetch attempt without retries, logs nothing when main has not moved, and
# reports an offline fetch only once no fetch has succeeded for 24 hours.
#
# Safe to run repeatedly. Independent steps run even if an earlier one failed, so the machine
# stays as usable as possible. Exits non-zero if any step failed; each failure is logged
# with "ERROR".
set -uo pipefail

SKILLS_REPO="${SKILLS_REPO:-$(cd "$(dirname "$0")/.." && pwd)}"
CODEX_HOME_DIR="${CODEX_HOME:-$HOME/.codex}"
CLAUDE_HOME_DIR="${CLAUDE_HOME:-$HOME/.claude}"
SYNC_MODE="${CUSTOM_SKILLS_SYNC_MODE:-scheduled}"
PLUGIN_MARKETPLACE=tinyrobot-plugins
PLUGIN_MARKETPLACE_SOURCE=tinyrobotcompany/plugins
status=0

log() { printf '%s custom-skills-sync: %s\n' "$(date '+%Y-%m-%dT%H:%M:%S')" "$*"; }
error() { log "ERROR: $*"; status=1; }

# Retry fetch only: merge conflicts and link errors require intervention, not retries.
fetch_with_retries() {
  local attempt
  for attempt in 1 2 3; do
    if GIT_TERMINAL_PROMPT=0 git -C "$SKILLS_REPO" fetch --quiet --prune origin; then
      return 0
    fi
    if [ "$attempt" -lt 3 ]; then
      log "fetch attempt $attempt/3 failed; retrying in 30 seconds"
      sleep 30
    fi
  done
  error "fetch from origin failed after 3 attempts"
  return 1
}

notify_failure() {
  # Static text avoids injecting repository paths or error output into AppleScript.
  if ! osascript -e 'display notification "Sync failed. Check the sync output or ~/Library/Logs/custom-skills-sync.log, then run sync-local.sh again." with title "Custom skills sync failed"'; then
    log "WARNING: failure notification could not be delivered; see ERROR lines above"
  fi
}

# Records each successful fetch, so poll mode can tell a brief outage from a lasting one.
git_common_dir() { git -C "$SKILLS_REPO" rev-parse --path-format=absolute --git-common-dir; }
fetch_stamp() { echo "$(git_common_dir)/custom-skills-last-fetch"; }
# Records when a lasting outage was last reported, so it is reported at most once a day.
offline_notice_stamp() { echo "$(git_common_dir)/custom-skills-offline-notified"; }
within_a_day() { [ -f "$1" ] && [ -n "$(find "$1" -mmin -1440 2>/dev/null)" ]; }

# Poll mode: one attempt; the next run, 15 minutes later, is the retry.
# Returns 0 after a fetch; 2 when offline but not to be reported (a fetch succeeded within
# 24 hours, or the outage was already reported within 24 hours); 1 when the outage is
# reported, which fails the run and notifies: at most once a day.
fetch_once_for_poll() {
  if GIT_TERMINAL_PROMPT=0 git -C "$SKILLS_REPO" fetch --quiet --prune origin; then
    rm -f "$(offline_notice_stamp)"
    return 0
  fi
  if within_a_day "$(fetch_stamp)"; then
    log "fetch from origin failed (offline?); will try again on the next run"
    return 2
  fi
  if within_a_day "$(offline_notice_stamp)"; then
    log "fetch from origin still failing; outage already reported today, will try again on the next run"
    return 2
  fi
  touch "$(offline_notice_stamp)" 2>/dev/null || true
  error "fetch from origin has failed for more than 24 hours; check the network and GitHub access, then run sync-local.sh"
  return 1
}

update_clone() {
  local branch before
  branch="$(git -C "$SKILLS_REPO" symbolic-ref --quiet --short HEAD 2>/dev/null || echo detached)"
  if [ "$branch" != "main" ]; then
    log "clone is on '$branch', not main; skipping update"
    return 0
  fi
  if [ "$SYNC_MODE" = poll ]; then
    local fetch_rc=0
    fetch_once_for_poll || fetch_rc=$?
    # Recently offline: skip the merge and succeed; the next run retries the fetch.
    [ "$fetch_rc" -eq 2 ] && return 0
    [ "$fetch_rc" -eq 0 ] || return 1
  else
    fetch_with_retries || return 1
  fi
  touch "$(fetch_stamp)" 2>/dev/null || true
  before="$(git -C "$SKILLS_REPO" rev-parse --short HEAD)"
  if ! git -C "$SKILLS_REPO" merge --quiet --ff-only origin/main; then
    error "cannot fast-forward main to origin/main (local commits or conflicting local edits); resolve manually"
    return 1
  fi
  local after
  after="$(git -C "$SKILLS_REPO" rev-parse --short HEAD)"
  if [ "$before" != "$after" ]; then
    log "clone updated $before -> $after"
  elif [ "$SYNC_MODE" != poll ]; then
    log "clone at $after"
  fi
}

# link <target> <link_path> <existing-entry policy>
#   backup-file: back up an existing regular file; refuse a directory
#   backup-any:  back up an existing file or directory
#   refuse:      never touch an existing non-symlink entry; report a conflict
# Any existing symlink at link_path is replaced. Returns non-zero (and sets status) on failure.
link() {
  local target="$1" path="$2" policy="$3" backup
  if ! mkdir -p "$(dirname "$path")"; then
    error "cannot create $(dirname "$path")"
    return 1
  fi
  if [ -L "$path" ]; then
    [ "$(readlink "$path")" = "$target" ] && return 0
    if ! rm "$path"; then
      error "cannot remove outdated link $path"
      return 1
    fi
  elif [ -e "$path" ]; then
    if [ "$policy" = "refuse" ] || { [ "$policy" = "backup-file" ] && [ ! -f "$path" ]; }; then
      error "conflict: $path exists and is not a link; left untouched. Move or rename it, then sync again"
      return 1
    fi
    backup="$path.backup-$(date '+%Y%m%d%H%M%S')"
    if ! mv "$path" "$backup"; then
      error "cannot back up $path"
      return 1
    fi
    log "backed up existing $path to $backup"
  fi
  if ! ln -s "$target" "$path"; then
    error "cannot link $path -> $target"
    return 1
  fi
  log "linked $path -> $target"
}

# Replace a ~/.codex/skills link (to the clone or anywhere else) with a real directory.
prepare_codex_skills_dir() {
  local skills_dir="$CODEX_HOME_DIR/skills" target resolved_target repo_target entries
  if [ -L "$skills_dir" ]; then
    target="$(readlink "$skills_dir")"
    resolved_target="$(cd -P "$skills_dir" 2>/dev/null && pwd -P)" || resolved_target=""
    repo_target="$(cd -P "$SKILLS_REPO" && pwd -P)" || return 1
    # Never disconnect someone's own skills: keep a foreign link whose folder has content.
    if [ -z "$resolved_target" ] && [ -e "$skills_dir" ]; then
      error "$skills_dir links to $target, which exists but cannot be read; left untouched and Codex skills not linked. Check its permissions, then sync again"
      return 1
    fi
    if [ -n "$resolved_target" ] && [ "$resolved_target" != "$repo_target" ]; then
      if ! entries="$(ls -A "$resolved_target" 2>/dev/null)"; then
        error "$skills_dir links to $target, which cannot be listed; left untouched and Codex skills not linked. Check its permissions, then sync again"
        return 1
      fi
      if [ -n "$entries" ]; then
        error "$skills_dir links to $target, which is not empty; left untouched and Codex skills not linked. Move its skills into a real $skills_dir folder (or remove the link), then sync again"
        return 1
      fi
    fi
    if ! rm "$skills_dir"; then
      error "cannot remove the $skills_dir link"
      return 1
    fi
    if ! mkdir -p "$skills_dir"; then
      # Never leave Codex without its skills path: put the old link back.
      if ln -s "$target" "$skills_dir"; then
        error "cannot create the $skills_dir directory; restored the previous link to $target"
      else
        error "cannot create the $skills_dir directory or restore the previous link; recreate it with: ln -s '$target' '$skills_dir'"
      fi
      return 1
    fi
    log "replaced $skills_dir link ($target) with a directory of per-skill links"
    if [ "$resolved_target" = "$repo_target" ] && [ -d "$SKILLS_REPO/.system" ]; then
      if mv "$SKILLS_REPO/.system" "$skills_dir/.system"; then
        log "moved Codex system skills from the clone to $skills_dir/.system"
      else
        error "cannot move Codex system skills to $skills_dir/.system"
        return 1
      fi
    fi
  fi
}

# link_skills <skills_dir>: link every top-level skill of the clone, prune dangling links.
link_skills() {
  local skills_dir="$1" dir name entry target
  if [ "$skills_dir" = "$CODEX_HOME_DIR/skills" ] && [ -L "$skills_dir" ]; then
    error "Codex skills directory is still a symlink; skills not linked"
    return 1
  fi
  if ! mkdir -p "$skills_dir"; then
    error "cannot create $skills_dir; skills not linked"
    return 1
  fi
  for dir in "$SKILLS_REPO"/*/; do
    dir="${dir%/}"
    name="$(basename "$dir")"
    [ -f "$dir/SKILL.md" ] || continue
    link "$dir" "$skills_dir/$name" refuse
  done
  for entry in "$skills_dir"/*; do
    [ -L "$entry" ] || continue
    target="$(readlink "$entry")"
    case "$target" in
      "$SKILLS_REPO"/*)
        if [ ! -e "$entry" ]; then
          if rm "$entry"; then log "pruned dangling link $entry"; else error "cannot prune $entry"; fi
        fi
        ;;
    esac
  done
}

# Logs that an installed plugin still waits for the marketplace; poll mode stays quiet.
plugin_waiting() { [ "$SYNC_MODE" = poll ] || log "$1 plugin $2 is at ${3:-no version}; the marketplace does not offer $4 yet"; }

codex_plugin_markets() { # name: the marketplaces Codex has the plugin installed from (needs neither jq nor the CLI)
  [ -f "$CODEX_HOME_DIR/config.toml" ] || return 0
  sed -n "s/^\[plugins\.\"$1@\([^\"]*\)\"\]$/\1/p" "$CODEX_HOME_DIR/config.toml"
}

codex_plugin_offered() { # name: prints the version the plugins marketplace offers to install (empty if none); fails if Codex cannot tell
  local listed
  listed="$(codex plugin list --marketplace "$PLUGIN_MARKETPLACE" --available --json 2>/dev/null)" || return 1
  printf '%s' "$listed" | jq -r --arg n "$1" '[.available[] | select(.name == $n) | .version][0] // empty' 2>/dev/null
}

codex_plugin_version() { # name: prints the version installed from the plugins marketplace (empty if none); fails if Codex cannot tell
  local listed
  listed="$(codex plugin list --marketplace "$PLUGIN_MARKETPLACE" --json 2>/dev/null)" || return 1
  printf '%s' "$listed" | jq -r --arg n "$1" '[.installed[] | select(.name == $n) | .version][0] // empty' 2>/dev/null
}

claude_plugin_version() { # list id: prints the version of id in a Claude plugin list (empty if absent); fails on unreadable output
  printf '%s' "$1" | jq -r --arg id "$2" '[.[] | select(.id == $id) | .version][0] // empty' 2>/dev/null
}

refresh_codex_plugin() { # name version markets
  local name="$1" want="$2" markets="$3" market have marketplaces offered
  command -v codex >/dev/null 2>&1 || { error "Codex plugin $name is installed but the codex command is not on PATH ($PATH); not refreshed"; return 1; }
  have="$(codex_plugin_version "$name")" || { error "cannot list Codex plugins; Codex plugin $name not refreshed"; return 1; }
  if [ "$have" != "$want" ]; then
    marketplaces="$(codex plugin marketplace list 2>/dev/null)" || { error "cannot list Codex marketplaces; Codex plugin $name not refreshed"; return 1; }
    if ! grep -q "^${PLUGIN_MARKETPLACE}[[:space:]]" <<< "$marketplaces"; then
      codex plugin marketplace add "$PLUGIN_MARKETPLACE_SOURCE" >/dev/null 2>&1 || { error "cannot add the $PLUGIN_MARKETPLACE_SOURCE marketplace to Codex; Codex plugin $name not refreshed"; return 1; }
    fi
    codex plugin marketplace upgrade "$PLUGIN_MARKETPLACE" >/dev/null 2>&1 || { error "cannot refresh the $PLUGIN_MARKETPLACE marketplace; Codex plugin $name not refreshed"; return 1; }
    if [ -z "$have" ]; then # not installed from the plugins marketplace yet: never install an older copy beside the current one
      offered="$(codex_plugin_offered "$name")" || { error "cannot list the $PLUGIN_MARKETPLACE marketplace; Codex plugin $name not refreshed"; return 1; }
      if [ "$offered" != "$want" ]; then plugin_waiting Codex "$name" "" "$want"; return 0; fi
    fi
    codex plugin add "$name@$PLUGIN_MARKETPLACE" >/dev/null 2>&1 || { error "cannot install Codex plugin $name from $PLUGIN_MARKETPLACE"; return 1; }
    have="$(codex_plugin_version "$name")" || { error "cannot check Codex plugin $name after installing it"; return 1; }
    if [ "$have" != "$want" ]; then plugin_waiting Codex "$name" "$have" "$want"; return 0; fi
    log "Codex plugin $name updated to $want"
  fi
  # Only once the current install is confirmed: retire installs from any other marketplace.
  for market in $markets; do
    [ "$market" = "$PLUGIN_MARKETPLACE" ] && continue
    if codex plugin remove "$name@$market" >/dev/null 2>&1; then log "removed Codex plugin $name@$market (retired marketplace)"; else error "cannot remove Codex plugin $name@$market"; fi
  done
}

refresh_claude_plugin() { # name version list
  local name="$1" want="$2" ids id have listed
  ids="$(printf '%s' "$3" | jq -r --arg n "$name@" '.[] | select(.id | startswith($n)) | .id' 2>/dev/null)" || { error "cannot read Claude's plugin list; Claude plugin $name not refreshed"; return 1; }
  [ -n "$ids" ] || { error "cannot find Claude plugin $name in Claude's plugin list; not refreshed"; return 1; }
  for id in $ids; do
    have="$(claude_plugin_version "$3" "$id")"
    [ "$have" != "$want" ] || continue
    if ! claude plugin marketplace update "${id#*@}" >/dev/null 2>&1 || ! claude plugin update "$id" >/dev/null 2>&1; then
      error "cannot update Claude plugin $id"; continue
    fi
    if ! listed="$(claude plugin list --json 2>/dev/null)" || ! have="$(claude_plugin_version "$listed" "$id")"; then
      error "cannot check Claude plugin $id after updating it"; continue
    fi
    if [ "$have" = "$want" ]; then log "Claude plugin $id updated to $want (restart Claude Code to load it)"; else plugin_waiting Claude "$id" "$have" "$want"; fi
  done
}

# Brings every plugin this machine already has to the version main declares. Plugins that
# are not installed are never touched, and without any installed plugin jq is not needed.
# With jq, Claude's whole plugin list is validated, so unreadable output is an error even
# when it does not mention a plugin; without jq, only a plugin it names is noticed.
refresh_installed_plugins() {
  local manifest plugin markets claude_list="" in_claude name want
  if command -v claude >/dev/null 2>&1; then
    if ! claude_list="$(claude plugin list --json 2>/dev/null)"; then
      error "cannot list Claude plugins; Claude plugins not refreshed"; claude_list=""
    elif command -v jq >/dev/null 2>&1 && ! printf '%s' "$claude_list" | jq -e 'type == "array" and all(.[]; type == "object" and (.id | type) == "string")' >/dev/null 2>&1; then
      error "cannot read Claude's plugin list; Claude plugins not refreshed"; claude_list=""
    fi
  fi
  for manifest in "$SKILLS_REPO"/plugins/*/plugin.json; do
    [ -f "$manifest" ] || continue
    plugin="$(basename "$(dirname "$manifest")")"
    markets="$(codex_plugin_markets "$plugin")"
    in_claude=
    if [ -z "$claude_list" ]; then :
    elif command -v jq >/dev/null 2>&1; then
      printf '%s' "$claude_list" | jq -e --arg n "$plugin@" 'any(.[]; .id | startswith($n))' >/dev/null 2>&1 && in_claude=yes
    else
      case "$claude_list" in *"$plugin@"*) in_claude=yes ;; esac
    fi
    [ -n "$markets" ] || [ -n "$in_claude" ] || continue
    if ! command -v jq >/dev/null 2>&1; then error "jq is required to refresh installed plugin $plugin; not refreshed"; continue; fi
    if ! name="$(jq -er .name "$manifest" 2>/dev/null)" || ! want="$(jq -er .version "$manifest" 2>/dev/null)"; then
      error "cannot read $manifest; plugin $plugin not refreshed"; continue
    fi
    [ "$name" = "$plugin" ] || { error "$manifest names $name, not its folder $plugin; not refreshed"; continue; }
    [ -z "$markets" ] || refresh_codex_plugin "$name" "$want" "$markets"
    [ -z "$in_claude" ] || refresh_claude_plugin "$name" "$want" "$claude_list"
  done
}

update_clone
link "$SKILLS_REPO/global-instructions/AGENTS.md" "$CODEX_HOME_DIR/AGENTS.md" backup-file
link "$SKILLS_REPO/global-instructions/CLAUDE.md" "$CLAUDE_HOME_DIR/CLAUDE.md" backup-file
if prepare_codex_skills_dir; then
  link_skills "$CODEX_HOME_DIR/skills"
fi
link_skills "$CLAUDE_HOME_DIR/skills"
refresh_installed_plugins
if [ "$status" -ne 0 ]; then notify_failure; fi
exit "$status"
