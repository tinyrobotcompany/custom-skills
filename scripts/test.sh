#!/bin/sh
# Single validation entry point: the pre-commit hook runs it, and CI should run it too.
# Fails if any test fails, if no tests are found, or if Node line coverage is below 80%.
set -eu
cd "$(dirname "$0")/.."

# Hooks export GIT_DIR/GIT_INDEX_FILE; do not leak them into fixture repositories.
for git_variable in $(git rev-parse --local-env-vars 2>/dev/null); do
  unset "$git_variable"
done

command -v node >/dev/null 2>&1 || { echo "test.sh: node is required" >&2; exit 1; }

node_tests="$(find .github/scripts tools -name '*.test.mjs' -type f 2>/dev/null | sort)"
shell_tests="$(find scripts/tests -name '*.test.sh' -type f 2>/dev/null | sort)"

if [ -z "$node_tests" ] && [ -z "$shell_tests" ]; then
  echo "test.sh: no tests found" >&2
  exit 1
fi

if [ -n "$node_tests" ]; then
  echo "== Node tests (line coverage gate: 80%)"
  # shellcheck disable=SC2086 # word splitting is intended: paths contain no spaces.
  node --test --experimental-test-coverage --test-coverage-lines=80 $node_tests
fi

for shell_test in $shell_tests; do
  echo "== $shell_test"
  bash "$shell_test"
done
