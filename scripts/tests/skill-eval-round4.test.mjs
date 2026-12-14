import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadCases} from '../skill-eval/cases.mjs';
import {round4Entries} from './skill-eval-study-fixture.mjs';
const root=fileURLToPath(new URL('../../evals',import.meta.url));
const round4Skills=()=>readdirSync(root).filter(skill=>loadCases(root,skill).some(c=>c.id.startsWith('r4-')));

test('every round 4 task is listed in a round 4 manifest and every listed task exists',()=>{
 const entries=round4Entries();
 assert.ok(entries.length>0);
 assert.deepEqual(entries.map(e=>e.skill).sort(),round4Skills().sort());
 for(const entry of entries)assert.deepEqual([...entry.cases].sort(),loadCases(root,entry.skill).filter(c=>c.id.startsWith('r4-')).map(c=>c.id).sort(),entry.skill);
});

test('round 4 tasks have six observable checklist points without workstation paths',()=>{
 for(const entry of round4Entries())for(const item of loadCases(root,entry.skill).filter(c=>c.id.startsWith('r4-'))){
  assert.equal(item.checklist.length,6,entry.skill+'/'+item.id);
  for(const point of item.checklist)assert.doesNotMatch(point.authority,/^~\//,entry.skill+'/'+item.id+'/'+point.id);
 }
});
