#!/bin/sh
set -eu
# Usage: sh security.sh [checkout]. Scans the checkout (default: this script's repository)
# but always runs the policy scripts next to this file, so CI can run the base commit's
# trusted copy against a PR checkout without executing the PR's own scripts.
here=$(cd "$(dirname "$0")" && pwd)
cd "${1:-$here/..}"
node "$here/repository-checks.mjs" workflows
scanner=$(node "$here/security-tools.mjs")
"$scanner" git --redact --log-opts=--all .
mkdir -p .artifacts
umask 077
scan_diff=$(mktemp "$PWD/.artifacts/staged-security.XXXXXX")
trap 'rm -f "$scan_diff"' EXIT
trap 'exit 129' HUP
trap 'exit 130' INT
trap 'exit 143' TERM
git diff --cached --no-ext-diff > "$scan_diff"
"$scanner" stdin --redact < "$scan_diff"
if [ -f package-lock.json ]; then
    npm audit --audit-level=high
else
    printf '%s\n' 'Dependency audit: no npm dependency manifest; Node standard-library tooling only.'
fi
