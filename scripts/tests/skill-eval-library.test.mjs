import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadCases,validateLibrary} from '../skill-eval/cases.mjs';
const root=fileURLToPath(new URL('../../evals',import.meta.url));
test('all twenty-six evaluation cases have a valid independently sourced shape',()=>{
 assert.equal(validateLibrary(root).length,26);
 for(const name of ['branch-discipline','clean-code','gdpr-compliance-review','test-driven-development','repository-bootstrap','azure-networking','ui-ux-design'])assert.ok(loadCases(root,name).length);
 assert.equal(existsSync(root+'/SKILL.md'),false);
});
test('clean-code and UI/UX have three concrete deliverable cases each',()=>{
 for(const name of ['clean-code','ui-ux-design']){
  const cases=loadCases(root,name).filter(c=>!c.id.startsWith('hard-'));assert.equal(cases.length,3);
  for(const entry of cases)assert.match(entry.task,/full.*code|complete.*code|concrete.*design/is);
 }
 const languages=loadCases(root,'clean-code').map(c=>c.task).join('\n');
 for(const language of ['C#','Swift','TypeScript'])assert.ok(languages.includes(language));
});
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
