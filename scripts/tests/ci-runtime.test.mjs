import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

test('shared CI validation provides the macOS tools needed by installer regression tests',()=>{
 const workflow=readFileSync('.github/workflows/ci.yaml','utf8');
 assert.match(workflow,/runs-on: macos-latest/);
 assert.match(workflow,/run: sh scripts\/test\.sh/);
 assert.match(readFileSync('scripts/tests/install-usage-report.test.sh','utf8'),/plutil -lint/);
});
