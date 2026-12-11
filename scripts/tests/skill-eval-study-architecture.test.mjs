import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('architecture enrolment retains its complete intended skill set',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../../docs/evaluations/catalog-cases-architecture.json',import.meta.url)));
 assert.deepEqual(manifest.entries.map(entry=>entry.skill).sort(),[
  "api-design",
  "app-design-principles",
  "application-architecture-patterns",
  "architecture-decision-records",
  "clean-architecture",
  "clean-code",
  "domain-modeling",
  "non-functional-requirements",
  "twelve-factor-app",
  "ui-ux-design"
]);
});
