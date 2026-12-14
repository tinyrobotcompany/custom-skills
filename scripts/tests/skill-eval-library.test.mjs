import {test} from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadCases,validateLibrary} from '../skill-eval/cases.mjs';
import {expectedLibraryCount} from './skill-eval-study-fixture.mjs';
const root=fileURLToPath(new URL('../../evals',import.meta.url));
test('all seeded and enrolled evaluation cases have a valid independently sourced shape',()=>{
 assert.equal(validateLibrary(root).length,expectedLibraryCount());
 for(const name of ['branch-discipline','clean-code','gdpr-compliance-review','test-driven-development','repository-bootstrap','azure-networking','ui-ux-design'])assert.ok(loadCases(root,name).length);
 assert.equal(existsSync(root+'/SKILL.md'),false);
});
test('clean-code and UI/UX have three concrete deliverable cases each',()=>{
 for(const name of ['clean-code','ui-ux-design']){
  const cases=loadCases(root,name).filter(c=>!c.id.startsWith('study-')&&!c.id.startsWith('hard-')&&!c.id.startsWith('r4-'));assert.equal(cases.length,3);
  for(const entry of cases)assert.match(entry.task,/full.*code|complete.*code|concrete.*design/is);
 }
 const languages=loadCases(root,'clean-code').map(c=>c.task).join('\n');
 for(const language of ['C#','Swift','TypeScript'])assert.ok(languages.includes(language));
});
