import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('platform enrolment retains its complete intended skill set',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../../docs/evaluations/catalog-cases-platform.json',import.meta.url)));
 assert.deepEqual(manifest.entries.map(entry=>entry.skill).sort(),[
  "azure-architecture",
  "azure-landing-zone",
  "azure-mcp",
  "azure-networking",
  "azure-security-best-practices",
  "azure-well-architected-framework",
  "mcp-servers",
  "microsoft-agent-framework",
  "microsoft-agent-framework-mcp"
]);
});
