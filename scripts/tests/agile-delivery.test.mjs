import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {loadCases} from '../skill-eval/cases.mjs';

const root = fileURLToPath(new URL('../..', import.meta.url));
const read = file => readFileSync(`${root}/${file}`, 'utf8');

test('agile delivery is discoverable by its skill name and shared agent routing', () => {
  assert.match(read('agile-delivery/SKILL.md'), /^---\nname: agile-delivery\n/);
  const agents = read('global-instructions/AGENTS.md');
  const section = agents.split('## 1.')[1].split('## 2.')[0];
  assert.match(section, /`agile-delivery`/);
  assert.match(read('global-instructions/CLAUDE.md'), /@~\/.codex\/AGENTS.md/);
  assert.match(read('CATALOG.md'), /`agile-delivery`/);
});

test('agile delivery evals cover initial scope, stalled work, handoff and feedback', () => {
  assert.deepEqual(loadCases(`${root}/evals`, 'agile-delivery').map(c => c.id),
    ['feedback-change', 'feedback-checkpoint', 'first-slice', 'stalled-loop']);
});
