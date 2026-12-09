#!/bin/sh
# Activate the versioned hooks for this clone and its worktrees. Safe to run repeatedly.
set -eu
cd "$(dirname "$0")/.."
git config --local core.hooksPath .githooks
printf '%s\n' 'Installed pre-commit hook: scripts/test.sh runs on the staged snapshot before every commit.'
