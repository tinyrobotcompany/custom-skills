import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('delivery enrolment retains its complete intended skill set',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../../docs/evaluations/catalog-cases-delivery.json',import.meta.url)));
 assert.deepEqual(manifest.entries.map(entry=>entry.skill).sort(),[
  "assurance-engineering",
  "branch-discipline",
  "ethical-hacking",
  "eu-ai-act-compliance-review",
  "gdpr-compliance-review",
  "gh-project-ops",
  "github-mcp",
  "production-incident-root-cause",
  "pull-request-review",
  "repository-bootstrap",
  "test-driven-development"
]);
});
