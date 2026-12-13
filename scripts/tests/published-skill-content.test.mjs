import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,existsSync} from 'node:fs';
import {contentContract} from '../plugin-content.mjs';
const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');

test('public bundles scope owner defaults explicitly and link to a versioned external operating model',()=>{
 for(const [skill,paths] of Object.entries(contentContract.assets)){
  if(!paths.includes('references/cross-skill-standards.md'))continue;
  const text=read(`${skill}/references/cross-skill-standards.md`);
  assert.match(text,/only.*Simon.*Tiny Robot/i,skill);
  assert.match(text,/user and repository instructions take precedence/i,skill);
  assert.match(text,/https:\/\/github.com\/tinyrobotcompany\/custom-skills\/blob\/[a-f0-9]{40}\/global-instructions\/AGENTS.md/,skill);
  assert.doesNotMatch(text,/`global-instructions\/AGENTS.md` in this catalog/,skill);
  assert.match(text,/intentionally pinned.*policy revision/i,skill);
  assert.match(text,/package provenance.*source revision/i,skill);
 }
});
test('Microsoft Agent Framework discovery promises the .NET implementation scope',()=>{
 const description=read('microsoft-agent-framework/SKILL.md').match(/^description: (.+)$/m)[1];
 assert.match(description,/\.NET/);assert.doesNotMatch(description,/Python/);
});
test('landing-zone cross references resolve inside the packaged skill',()=>{
 const text=read('azure-landing-zone/references/resource-group-separation.md').split('## Cross-References')[1];
 for(const [,file]of text.matchAll(/`([^`]+\.md)`/g))assert.ok(existsSync(new URL('../../azure-landing-zone/references/'+file,import.meta.url)),file);
});
test('Project inspection has a read-only preflight and write scope requires an authorized mutation',()=>{
 const text=read('gh-project-ops/SKILL.md');
 const readOnly=text.split('## Read-only operations')[1]?.split('## Write operations')[0];
 assert.ok(readOnly,'separate read-only authorization');
 assert.match(readOnly,/-s read:project/);assert.doesNotMatch(readOnly,/-s project\b/);
 const write=text.split('## Write operations')[1]?.split('## Cross-Skill Standards')[0];
 assert.match(write,/explicitly requested/i);assert.match(write,/target project.*intended mutation/i);assert.match(write,/-s project\b/);
});
