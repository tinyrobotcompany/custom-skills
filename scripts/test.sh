#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ "${1:-}" = --staged ]; then
    mkdir -p .artifacts
    snapshot=$(mktemp -d "$PWD/.artifacts/staged.XXXXXX")
    trap 'rm -rf "$snapshot"' EXIT HUP INT TERM
    tree=$(git write-tree)
    git archive "$tree" | tar -x -C "$snapshot"
    for git_variable in $(git rev-parse --local-env-vars); do unset "$git_variable"; done
    cd "$snapshot"
    exec_status=0
    sh scripts/test.sh || exec_status=$?
    exit "$exec_status"
fi
for git_variable in $(git rev-parse --local-env-vars); do unset "$git_variable"; done
mkdir -p .artifacts/tmp
TMPDIR="$PWD/.artifacts/tmp"
export TMPDIR
run_suite() {
    report="$1"
    shift
    if ! node --test --experimental-test-isolation=none --test-reporter=tap --experimental-test-coverage --test-coverage-lines=80 "$@" > "$report" 2>&1; then
        cat "$report"
        return 1
    fi
    cat "$report"
    grep -E '^[[:space:]]*# Subtest:' "$report" | grep -qv '\.test\.mjs$' || { echo 'No tests discovered' >&2; return 1; }
}
run_suite .artifacts/repository-tests.tap .github/scripts/*.test.mjs scripts/tests/*.test.mjs
if [ -d tools/usage-report/test ]; then
    run_suite .artifacts/usage-report-tests.tap tools/usage-report/test/*.test.mjs
fi
for suite in scripts/tests/*.test.sh; do
    [ -f "$suite" ] || continue
    bash "$suite"
done
node scripts/repository-checks.mjs workflows
node scripts/repository-checks.mjs skills
node scripts/repository-checks.mjs instructions
node scripts/skill-eval.mjs --validate
