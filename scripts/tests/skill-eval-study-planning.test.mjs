import {judgePrompt} from '../skill-eval/prompts.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('planning enrolment retains its complete intended skill set',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../../docs/evaluations/catalog-cases-planning.json',import.meta.url)));
 assert.deepEqual(manifest.entries.map(entry=>entry.skill).sort(),[
  "plan",
  "plan-intake",
  "plan-prd",
  "plan-stack"
]);
});

test('plan-stack study cases keep the unassessed flag out of the judge prompt', () => {
  const cases = ['study-local-backend', 'study-mobile-only', 'study-local-data'];
  const manifest = JSON.parse(readFileSync(new URL('../../docs/evaluations/catalog-cases-planning.json', import.meta.url)));
  assert.deepEqual(manifest.entries.find(entry => entry.skill === 'plan-stack').cases, cases);
  for (const name of cases) {
    const example = JSON.parse(readFileSync(new URL('../../evals/plan-stack/' + name + '.json', import.meta.url)));
    const prompt = judgePrompt(example, 'first', 'second');
    assert.doesNotMatch(prompt, /coveredBySkill/);
    for (const item of example.checklist) {
      // Study convention, docs/evaluations/README.md. False means unassessed, even for an explicit skill rule.
      assert.equal(item.coveredBySkill, false);
      assert.ok(prompt.includes(JSON.stringify(item.point)));
    }
  }
  const guide = readFileSync(new URL('../../docs/evaluations/README.md', import.meta.url), 'utf8');
  assert.match(guide, /plan-stack.*coveredBySkill.*unassessed/);
});
