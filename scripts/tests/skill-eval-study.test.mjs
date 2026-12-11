import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {loadCases} from '../skill-eval/cases.mjs';
import {studyEntries} from './skill-eval-study-fixture.mjs';
const root=fileURLToPath(new URL('../..',import.meta.url));
test('every enrolled catalog skill has exactly three standards-or-owner-policy sourced, self-contained study cases',()=>{
 const entries=studyEntries();assert.ok(entries.length>0,'No study skills enrolled');
 const seen=new Set();
 for(const entry of entries){
  assert.equal(seen.has(entry.skill),false,entry.skill);seen.add(entry.skill);
  assert.ok(existsSync(join(root,entry.skill,'SKILL.md')),entry.skill);
  assert.equal(entry.cases.length,3,entry.skill);assert.equal(new Set(entry.cases).size,3);
  const cases=loadCases(join(root,'evals'),entry.skill).filter(c=>c.id.startsWith('study-'));
  assert.deepEqual(cases.map(c=>c.id).sort(),[...entry.cases].sort());
  for(const item of cases){
   assert.ok(item.task.trim().split(/\s+/).length<=300,item.id);
   assert.equal(item.checklist.length,6,item.id);
   for(const p of item.checklist){assert.equal(p.coveredBySkill,false);assert.doesNotMatch(p.authority,/SKILL\.md|cross-skill/);}
  }
 }
});
