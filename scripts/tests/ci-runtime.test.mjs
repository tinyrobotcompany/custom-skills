import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

const shellSuites=['scripts/tests/install-usage-report.test.sh','scripts/tests/sync-local.test.sh'];

test('shared CI validation runs on Linux, where GitHub reliably assigns runners',()=>{
 const workflow=readFileSync('.github/workflows/ci.yaml','utf8');
 assert.match(workflow,/runs-on: ubuntu-latest/);
 assert.doesNotMatch(workflow,/runs-on: macos/);
 assert.match(workflow,/run: sh scripts\/test\.sh/);
});

test('LaunchAgent plists are checked with the portable plist tool, plus plutil where macOS has it',()=>{
 for(const suite of shellSuites){
  const source=readFileSync(suite,'utf8');
  assert.match(source,/plist-tool\.mjs/,suite);
  assert.doesNotMatch(source.replace(/command -v plutil[^\n]*\n?/g,''),/plutil -extract/,suite);
 }
 assert.match(readFileSync('scripts/tests/install-usage-report.test.sh','utf8'),/command -v plutil[^\n]*plutil -lint/);
});

test('shell suites avoid BSD-only stat flags',()=>{
 for(const suite of shellSuites)assert.doesNotMatch(readFileSync(suite,'utf8'),/stat -f/,suite);
});
