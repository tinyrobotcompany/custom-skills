import {test} from 'node:test';
import assert from 'node:assert/strict';
import {fileURLToPath} from 'node:url';
import {loadCases} from '../skill-eval/cases.mjs';
import {pilotEntries} from './skill-eval-study-fixture.mjs';
const root=fileURLToPath(new URL('../../evals',import.meta.url));
test('five evaluated skills each retain three short hard cases with observable checklists',()=>{
 for(const skill of ['ui-ux-design','gdpr-compliance-review','eu-ai-act-compliance-review','ethical-hacking','repository-bootstrap']){
  const cases=loadCases(root,skill).filter(c=>c.id.startsWith('hard-'));
  assert.equal(cases.length,3,skill);
  for(const entry of cases){
   assert.ok(entry.task.trim().split(/\s+/).length<=300,entry.id);
   assert.ok(entry.checklist.length>=6&&entry.checklist.length<=10,entry.id);
  }
 }
});
test('repository hard cases include their governing constraints without a local-file dependency',()=>{
 for(const entry of loadCases(root,'repository-bootstrap').filter(c=>c.id.startsWith('hard-'))){
  assert.doesNotMatch(entry.task,/~\/\.codex/);
  for(const point of entry.checklist)assert.doesNotMatch(point.authority,/^~\//);
 }
});

test('pilot manifest retains the five skills and matches all hard cases',()=>{
 const entries=pilotEntries();
 assert.deepEqual(entries.map(e=>e.skill).sort(),['ethical-hacking','eu-ai-act-compliance-review','gdpr-compliance-review','repository-bootstrap','ui-ux-design']);
 for(const entry of entries)assert.deepEqual([...entry.cases].sort(),loadCases(root,entry.skill).filter(c=>c.id.startsWith('hard-')).map(c=>c.id).sort());
});

test('pilot authorities do not depend on a workstation home directory',()=>{
 for(const entry of pilotEntries()){
  for(const item of loadCases(root,entry.skill).filter(c=>c.id.startsWith('hard-'))){
   for(const point of item.checklist)assert.doesNotMatch(point.authority,/^~\//,entry.skill+'/'+item.id+'/'+point.id);
  }
 }
});
