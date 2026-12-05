#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
node scripts/repository-checks.mjs workflows
scanner=$(node scripts/security-tools.mjs)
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
