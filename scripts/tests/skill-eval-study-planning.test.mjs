import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('planning enrolment retains its complete intended skill set',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../../docs/evaluations/catalog-cases-planning.json',import.meta.url)));
 assert.deepEqual(manifest.entries.map(entry=>entry.skill).sort(),[
  "plan",
  "plan-intake",
  "plan-stack"
]);
});
