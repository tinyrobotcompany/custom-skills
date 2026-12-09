#!/usr/bin/env bash
# Behaviour tests for .githooks/pre-commit, scripts/test.sh and scripts/setup-hooks.sh.
# Each test builds a throwaway repository under .artifacts/ holding copies of the real
# scripts and small synthetic test suites, so the real suite never runs recursively.
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/../.." && pwd)"

# Hooks export GIT_DIR/GIT_INDEX_FILE; do not leak them into fixture repositories.
for git_variable in $(git rev-parse --local-env-vars); do unset "$git_variable"; done

mkdir -p "$ROOT/.artifacts"
failures=0
tests=0

fail() { echo "  FAIL: $*"; failures=$((failures + 1)); }

passing_module() {
  mkdir -p "$1/.github/scripts"
  printf 'export const add = (a, b) => a + b;\n' > "$1/.github/scripts/add.mjs"
  cat > "$1/.github/scripts/add.test.mjs" <<'EOF'
import test from 'node:test';
import assert from 'node:assert/strict';
import { add } from './add.mjs';
test('add sums two numbers', () => { assert.equal(add(1, 2), 3); });
EOF
}

new_fixture() {
  FIX="$(mktemp -d "$ROOT/.artifacts/hooks-test.XXXXXX")"
  mkdir -p "$FIX/scripts/tests" "$FIX/.githooks"
  cp "$ROOT/scripts/test.sh" "$ROOT/scripts/setup-hooks.sh" "$FIX/scripts/"
  cp "$ROOT/.githooks/pre-commit" "$FIX/.githooks/"
  printf '.artifacts/\n' > "$FIX/.gitignore"
  git -C "$FIX" init -q -b main
  git -C "$FIX" config user.email test@example.invalid
  git -C "$FIX" config user.name test
  git -C "$FIX" config commit.gpgsign false
}

run_test() {
  tests=$((tests + 1))
  echo "- $1"
  "$1"
  rm -rf "$FIX"
}

test_setup_sets_hooks_path_and_is_repeatable() {
  new_fixture
  sh "$FIX/scripts/setup-hooks.sh" >/dev/null || fail "first setup run failed"
  sh "$FIX/scripts/setup-hooks.sh" >/dev/null || fail "second setup run failed"
  [ "$(git -C "$FIX" config --local core.hooksPath)" = ".githooks" ] || fail "core.hooksPath is not .githooks"
}

test_runner_passes_with_passing_suites() {
  new_fixture
  passing_module "$FIX"
  printf '#!/usr/bin/env bash\nexit 0\n' > "$FIX/scripts/tests/ok.test.sh"
  sh "$FIX/scripts/test.sh" >/dev/null 2>&1 || fail "runner failed with passing suites"
}

test_runner_fails_when_a_node_test_fails() {
  new_fixture
  passing_module "$FIX"
  sed -i '' 's/3)/4)/' "$FIX/.github/scripts/add.test.mjs"
  if sh "$FIX/scripts/test.sh" >/dev/null 2>&1; then fail "runner passed with a failing node test"; fi
}

test_runner_fails_when_a_shell_test_fails() {
  new_fixture
  passing_module "$FIX"
  printf '#!/usr/bin/env bash\nexit 1\n' > "$FIX/scripts/tests/broken.test.sh"
  if sh "$FIX/scripts/test.sh" >/dev/null 2>&1; then fail "runner passed with a failing shell test"; fi
}

test_runner_fails_when_no_tests_are_found() {
  new_fixture
  if sh "$FIX/scripts/test.sh" >/dev/null 2>&1; then fail "runner passed with zero tests"; fi
}

test_runner_fails_when_line_coverage_is_below_80() {
  new_fixture
  passing_module "$FIX"
  {
    printf 'export function unused(x) {\n'
    for i in $(seq 1 40); do printf '  x = x + %s;\n' "$i"; done
    printf '  return x;\n}\n'
  } >> "$FIX/.github/scripts/add.mjs"
  if sh "$FIX/scripts/test.sh" >/dev/null 2>&1; then fail "runner passed with line coverage below 80%"; fi
}

test_hook_blocks_commit_of_failing_staged_test() {
  new_fixture
  passing_module "$FIX"
  sh "$FIX/scripts/setup-hooks.sh" >/dev/null
  git -C "$FIX" add -A
  git -C "$FIX" commit -q -m "initial" >/dev/null 2>&1 || fail "hook rejected a passing commit"
  sed -i '' 's/3)/4)/' "$FIX/.github/scripts/add.test.mjs"
  git -C "$FIX" add -A
  # Restore the working copy so only the staged snapshot is broken.
  sed -i '' 's/4)/3)/' "$FIX/.github/scripts/add.test.mjs"
  if git -C "$FIX" commit -q -m "broken" >/dev/null 2>&1; then fail "hook accepted a commit whose staged test fails"; fi
  [ -z "$(ls -A "$FIX/.artifacts" 2>/dev/null)" ] || fail "hook left its staged snapshot behind"
}

run_test test_setup_sets_hooks_path_and_is_repeatable
run_test test_runner_passes_with_passing_suites
run_test test_runner_fails_when_a_node_test_fails
run_test test_runner_fails_when_a_shell_test_fails
run_test test_runner_fails_when_no_tests_are_found
run_test test_runner_fails_when_line_coverage_is_below_80
run_test test_hook_blocks_commit_of_failing_staged_test

echo "$tests tests, $failures failures"
[ "$failures" -eq 0 ]
