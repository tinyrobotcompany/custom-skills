// Step S5 and approval A1 (docs/rules/PS-plan-stack.md): the writer records the stack review, waits for A1, and
// acts on Simon's Plan tab replies; the plan-stack skill drives it. Fixture based on plant-care-a1.
import example from './fixtures/plan-stack/stack-review.mjs';
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { lstatSync, chmodSync, linkSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { run } from '../../plan/scripts/plan-state.mjs';
import { validate } from '../../plan/contracts/json-schema-lite.mjs';
import { boardProblems, planProblems, replyFileName, replyProblems } from '../../plan/contracts/plan-contracts.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const read = (file) => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const schema = read('plan/contracts/plan-state.schema.json');
const workflow = read('plan/workflow.json');
const fixture = JSON.stringify(example);
const LAYERS = ['language-runtime', 'backend', 'frontend-mobile', 'data-storage', 'hosting-iac', 'ci-cd', 'testing', 'identity-security', 'ai-agents'];
mkdirSync(path.join(root, '.artifacts'), { recursive: true });
const scratch = mkdtempSync(path.join(root, '.artifacts', 'plan-stack-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

let clock = Date.parse('2026-12-14T11:00:00Z');
const now = () => new Date((clock += 1000));
let count = 0;
const sb = (planDir, ...args) => run([...args, '--plan', planDir], { now, stateDir: path.dirname(path.dirname(planDir)) });
const plan = (planDir) => JSON.parse(readFileSync(path.join(planDir, 'plan.json'), 'utf8'));
const planText = (planDir) => readFileSync(path.join(planDir, 'plan.json'), 'utf8');
const sound = (planDir) => [...validate(schema, plan(planDir)), ...planProblems(plan(planDir), workflow, readdirSync(planDir))];
const ok = (result) => { assert.equal(result.code, 0, result.out); return result; };
const refused = (result, text) => { assert.notEqual(result.code, 0, result.out); assert.match(result.out, text); };

/** A plan through S4, with every base question answered, and S5 working. */
function inS5() {
  const planDir = path.join(scratch, `state-${++count}`, 'plans', 'plant-care');
  ok(sb(planDir, 'start', '--idea', 'Remind me to water my plants', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', 'sb-plan-1'));
  ok(sb(planDir, 'step', 'S1', 'done', '--note', 'Understood.'));
  ok(sb(planDir, 'step', 'S2', 'notApplicable', '--reason', 'new repository', '--by', 'planner'));
  ok(sb(planDir, 'step', 'S3', 'working'));
  for (const q of workflow.questions) ok(sb(planDir, 'ask', q.id));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  for (const q of workflow.questions) ok(sb(planDir, 'answer', q.id, '--text', 'Yes'));
  ok(sb(planDir, 'step', 'S3', 'done'));
  ok(sb(planDir, 'step', 'S4', 'working'));
  ok(sb(planDir, 'wait', 'followUpsDone'));
  ok(sb(planDir, 'followups-done'));
  ok(sb(planDir, 'step', 'S4', 'done'));
  ok(sb(planDir, 'step', 'S5', 'working'));
  return planDir;
}

/** A review file outside the plan folder, as the skill drafts it; `change` edits the fixture first. */
function draft(planDir, change = (review) => review, name = 'draft.json') {
  const file = path.join(path.dirname(path.dirname(planDir)), name);
  writeFileSync(file, JSON.stringify(change(JSON.parse(fixture))));
  return file;
}

const replyFrom = (planDir, fields) => {
  const p = plan(planDir);
  const reply = { schemaVersion: 1, planId: p.id, revision: p.revision, at: now().toISOString(), source: 'tab', text: null, part: null, ...fields };
  mkdirSync(path.join(planDir, 'replies'), { recursive: true });
  writeFileSync(path.join(planDir, 'replies', replyFileName(reply, '0a1b2c3d')), JSON.stringify(reply));
  return reply;
};

/** A plan waiting for A1 on a recorded review. */
function waitingAtA1() {
  const planDir = inS5();
  ok(sb(planDir, 'review', '--file', draft(planDir)));
  ok(sb(planDir, 'wait', 'approval', 'A1', '--step', 'S5'));
  return planDir;
}

test('PS13: the contracts include the stack review schema and rules, copied from Switchboard', () => {
  const source = read('plan/contracts/SOURCE.json');
  assert.ok(source.files['stack-review.schema.json'], 'stack-review.schema.json is copied');
  assert.equal(source.files['stack-review.schema.json'].from, 'docs/contracts/stack-review.schema.json');
  for (const [file, { sha256 }] of Object.entries(source.files)) {
    assert.equal(createHash('sha256').update(readFileSync(path.join(root, 'plan/contracts', file))).digest('hex'), sha256, file);
  }
  assert.match(readFileSync(path.join(root, 'plan/contracts/plan-contracts.mjs'), 'utf8'), /export function stackReviewProblems\(/);
});

test('PS1: the review is recorded only while S5 is working and the plan waits for nothing', () => {
  const planDir = inS5();
  const file = draft(planDir);
  ok(sb(planDir, 'review', '--file', file));
  ok(sb(planDir, 'wait', 'approval', 'A1', '--step', 'S5'));
  const before = planText(planDir);
  refused(sb(planDir, 'review', '--file', file), /S5 waits for Simon's approval: nothing in it changes until his reply/);
  assert.equal(planText(planDir), before);

  const early = path.join(scratch, `state-${++count}`, 'plans', 'plant-care');
  ok(sb(early, 'start', '--idea', 'Remind me', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-'));
  refused(sb(early, 'review', '--file', file), /the stack review is recorded in S5, which is not working/);
  assert.ok(!existsSync(path.join(early, 'stack-review.json')));

  // Once approved, the review is never replaced (PS3).
  const approved = waitingAtA1();
  replyFrom(approved, { kind: 'approve', target: 'A1' });
  ok(sb(approved, 'replies'));
  const kept = readFileSync(path.join(approved, 'stack-review.json'), 'utf8');
  const recorded = planText(approved);
  refused(sb(approved, 'review', '--file', revised(approved, 'Changed after approval.', 'late.json')), /the stack review is recorded in S5, which is done/);
  assert.equal(readFileSync(path.join(approved, 'stack-review.json'), 'utf8'), kept);
  assert.equal(planText(approved), recorded);
});

test('PS1: a review that fails the schema, the rules, its size or is a link is refused whole, naming the problem', () => {
  const planDir = inS5();
  const before = planText(planDir);
  const cases = [
    [draft(planDir, (r) => ({ ...r, layers: r.layers.slice(1) }), 'schema.json'), /the stack review does not match its schema/],
    [draft(planDir, (r) => ({ ...r, planId: 'another-plan' }), 'rules.json'), /another-plan/],
    [draft(planDir, (r) => ({ ...r, layers: r.layers.map((l, i) => (i === 0 ? { ...l, basedOn: ['Q-99'] } : l)) }), 'question.json'), /Q-99/],
  ];
  for (const date of ['2026-12-13', '2026-12-15']) {
    cases.push([draft(planDir, r => {
      r.facts.at(-1).checkedAt = date;
      return r;
    }, date + '.json'), /checkedAt.*2026-12-14/]); // PS9
  }
  const big = path.join(path.dirname(path.dirname(planDir)), 'big.json');
  writeFileSync(big, ' '.repeat(1024 * 1024 + 1));
  cases.push([big, /the stack review is larger than 1 MiB/]);
  const link = path.join(path.dirname(path.dirname(planDir)), 'link.json');
  symlinkSync(draft(planDir, undefined, 'target.json'), link);
  cases.push([link, /the stack review must be a plain file, not a link/]);
  for (const [file, problem] of cases) {
    refused(sb(planDir, 'review', '--file', file), problem);
    assert.equal(planText(planDir), before, `${path.basename(file)} changed plan.json`);
    assert.ok(!existsSync(path.join(planDir, 'stack-review.json')), `${path.basename(file)} wrote the review`);
  }
});

test('PS1: bound the formatted file as well as the compact draft', () => {
  const d = inS5();
  for (const n of [880, 890]) {
    const r = JSON.parse(fixture);
    const x = '\x01'.repeat(n); // Six bytes per JSON escape.
    for (const l of r.layers) if (l.alternatives.length) l.alternatives = Array(5).fill({ name: 'a', for: x, against: x });
    r.facts = Array.from({ length: 100 }, (_, i) => ({ ...example.facts[i % example.facts.length], fact: '\x01'.repeat(1000) }));
    const file = draft(d, () => r);
    assert.ok(statSync(file).size < 1048576);
    const fits = Buffer.byteLength(JSON.stringify(r, null, 2)) + 1 <= 1048576;
    assert.equal(fits, n === 880);
    const before = planText(d);
    const result = sb(d, 'review', '--file', file);
    if (fits) ok(result);
    else {
      refused(result, /larger than 1 MiB/);
      assert.equal(planText(d), before);
      assert.equal(plan(d).history.at(-1).text, recorded(d));
    }
  }
});

test('PS2: the review is saved privately, recorded as the S5 output with its nine rows, and raises the revision', () => {
  const planDir = inS5();
  const revision = plan(planDir).revision;
  ok(sb(planDir, 'review', '--file', draft(planDir)));
  const saved = path.join(planDir, 'stack-review.json');
  assert.equal(statSync(saved).mode & 0o777, 0o600);
  assert.deepEqual(JSON.parse(readFileSync(saved, 'utf8')), JSON.parse(fixture));
  const p = plan(planDir);
  assert.equal(p.revision, revision + 1);
  const output = p.outputs.find((o) => o.id === 'stack-review');
  assert.equal(output.kind, 'stackReview');
  assert.equal(output.step, 'S5');
  assert.equal(output.file, 'stack-review.json');
  assert.deepEqual(output.parts.map((part) => part.id), LAYERS);
  assert.equal(p.outputs.length, 1, 'one output, recorded once');
  assert.deepEqual(sound(planDir), []);
  assert.deepEqual(readdirSync(planDir).filter((f) => f.includes('.tmp') || f.startsWith('.')), [], 'no temporary file is left');
});

test('PS2: a save that fails leaves the review file as it was: none the first time, the last one after', () => {
  const planDir = inS5();
  const stateDir = path.dirname(path.dirname(planDir));
  // Something else changes plan.json just before the save, so the save is refused.
  const interfere = () => writeFileSync(path.join(planDir, 'plan.json'), planText(planDir).replace('"idea"', '"idea" '));
  const first = run(['review', '--file', draft(planDir), '--plan', planDir], { now, stateDir, beforeSave: interfere });
  refused(first, /plan\.json changed since it was read/);
  assert.ok(!existsSync(path.join(planDir, 'stack-review.json')), 'no review file without its revision');
  assert.deepEqual(readdirSync(planDir).filter((f) => f.startsWith('.')), [], 'nothing left behind');

  const recordedDir = inS5();
  ok(sb(recordedDir, 'review', '--file', draft(recordedDir)));
  const kept = readFileSync(path.join(recordedDir, 'stack-review.json'), 'utf8');
  const again = run(['review', '--file', revised(recordedDir, 'Never recorded.', 'unsaved.json'), '--plan', recordedDir],
    { now, stateDir: path.dirname(path.dirname(recordedDir)), beforeSave: () => writeFileSync(path.join(recordedDir, 'plan.json'), planText(recordedDir).replace('"idea"', '"idea" ')) });
  refused(again, /plan\.json changed since it was read/);
  assert.equal(readFileSync(path.join(recordedDir, 'stack-review.json'), 'utf8'), kept, 'the recorded review is back');
  assert.deepEqual(readdirSync(recordedDir).filter((f) => f.startsWith('.')), [], 'nothing left behind');
});

test('PS2: a review left half-recorded by a crash is undone by the next command', () => {
  const pending = (planDir, fields) => writeFileSync(path.join(planDir, '.stack-review.json.pending'), JSON.stringify(fields), { mode: 0o600 });
  const leftovers = (planDir) => readdirSync(planDir).filter((f) => f.startsWith('.'));

  // Replaced, then a crash before the save: the recorded review comes back.
  const replaced = inS5();
  ok(sb(replaced, 'review', '--file', draft(replaced)));
  const recorded = readFileSync(path.join(replaced, 'stack-review.json'), 'utf8');
  const keptName = '.stack-review.json.0a1b2c3d4e5f.kept';
  copyFileSync(path.join(replaced, 'stack-review.json'), path.join(replaced, keptName));
  writeFileSync(path.join(replaced, 'stack-review.json'), '{"never":"recorded"}');
  pending(replaced, { revision: plan(replaced).revision, kept: keptName });
  ok(sb(replaced, 'replies'));
  assert.equal(readFileSync(path.join(replaced, 'stack-review.json'), 'utf8'), recorded);
  assert.deepEqual(leftovers(replaced), []);

  // The first one, then a crash before the save: no review file is left.
  const first = inS5();
  writeFileSync(path.join(first, 'stack-review.json'), '{"never":"recorded"}');
  pending(first, { revision: plan(first).revision, kept: null });
  ok(sb(first, 'replies'));
  assert.ok(!existsSync(path.join(first, 'stack-review.json')));
  assert.deepEqual(leftovers(first), []);

  // Saved, then a crash before the tidy-up: the new review stays, the rest is tidied.
  const saved = inS5();
  ok(sb(saved, 'review', '--file', draft(saved)));
  const current = readFileSync(path.join(saved, 'stack-review.json'), 'utf8');
  copyFileSync(path.join(saved, 'stack-review.json'), path.join(saved, keptName));
  pending(saved, { revision: plan(saved).revision - 1, kept: keptName });
  ok(sb(saved, 'replies'));
  assert.equal(readFileSync(path.join(saved, 'stack-review.json'), 'utf8'), current);
  assert.deepEqual(leftovers(saved), []);
  assert.deepEqual(sound(saved), []);

  // A marker cut short by a crash is from before any review file changed: removed, and the command goes on.
  const cut = inS5();
  writeFileSync(path.join(cut, '.stack-review.json.pending'), '{"revis');
  ok(sb(cut, 'replies'));
  assert.deepEqual(leftovers(cut), []);

  // A marker naming a file that is not a kept review is refused, never dropped: someone must look.
  const odd = inS5();
  ok(sb(odd, 'review', '--file', draft(odd)));
  pending(odd, { revision: plan(odd).revision, kept: '../plan.json' });
  refused(sb(odd, 'replies'), /could not be read: compare stack-review\.json with plan\.json/);
  assert.ok(existsSync(path.join(odd, '.stack-review.json.pending')));
});

test('PS3: comments alone never let the review change; a request for changes does', () => {
  const planDir = waitingAtA1();
  replyFrom(planDir, { kind: 'comment', target: 'A1', text: 'Why not Cosmos DB?', part: { output: 'stack-review', id: 'data-storage' } });
  ok(sb(planDir, 'replies'));
  refused(sb(planDir, 'review', '--file', draft(planDir)), /S5 waits for Simon's approval/);

  replyFrom(planDir, { kind: 'requestChanges', target: 'A1', text: 'Use Postgres' });
  ok(sb(planDir, 'replies'));
  ok(sb(planDir, 'review', '--file', draft(planDir, (r) => ({ ...r, layers: r.layers.map((l) => ({ ...l, reason: `${l.reason} Revised.` })) }))));
  assert.match(readFileSync(path.join(planDir, 'stack-review.json'), 'utf8'), /Revised\./);
  assert.equal(plan(planDir).outputs.length, 1, 'recorded again, never twice');
  assert.deepEqual(sound(planDir), []);

  // The loop goes on: it waits again, and an approval then finishes S5 (PS11).
  ok(sb(planDir, 'wait', 'approval', 'A1', '--step', 'S5'));
  replyFrom(planDir, { kind: 'approve', target: 'A1' });
  ok(sb(planDir, 'replies'));
  assert.equal(plan(planDir).steps.find((s) => s.id === 'S5').status, 'done');
  assert.deepEqual(sound(planDir), []);
});

test('PS3: before the wait the planner may record the review as often as it revises it', () => {
  const planDir = inS5();
  ok(sb(planDir, 'review', '--file', draft(planDir)));
  const revision = plan(planDir).revision;
  ok(sb(planDir, 'review', '--file', revised(planDir, 'Second draft.', 'second.json')));
  assert.equal(plan(planDir).revision, revision + 1);
  assert.match(readFileSync(path.join(planDir, 'stack-review.json'), 'utf8'), /Second draft\./);
  assert.equal(plan(planDir).outputs.length, 1);
});

test('PS4: the plan waits for A1 only on a recorded review, naming that one output', () => {
  const planDir = inS5();
  refused(sb(planDir, 'wait', 'approval', 'A1', '--step', 'S5'), /record the stack review first/);
  ok(sb(planDir, 'review', '--file', draft(planDir)));
  refused(sb(planDir, 'wait', 'approval', 'A2', '--step', 'S5'), /S5 waits for A1, not A2/);
  ok(sb(planDir, 'wait', 'approval', 'A1', '--step', 'S5'));
  const p = plan(planDir);
  assert.deepEqual(p.waitingFor, { kind: 'approval', step: 'S5', approval: 'A1', approvalRevision: p.revision, outputs: ['stack-review'] });
  assert.equal(p.steps.find((s) => s.id === 'S5').status, 'waitingForSimon');
  assert.deepEqual(sound(planDir), []);
});

const recorded = (planDir) => `stack-review sha256 ${createHash('sha256').update(readFileSync(path.join(planDir, 'stack-review.json'))).digest('hex')}`;
const revised = (planDir, words, name) => draft(planDir, (r) => ({ ...r, layers: r.layers.map((l) => ({ ...l, reason: `${l.reason} ${words}` })) }), name);

test('PS4: each recorded review adds outputRecorded with the sha256 of stack-review.json', () => {
  const planDir = waitingAtA1();
  const last = plan(planDir).history.findLast((h) => h.kind === 'outputRecorded');
  assert.deepEqual(last && { target: last.target, text: last.text, by: last.by, source: last.source }, { target: 'S5', text: recorded(planDir), by: 'planner', source: 'planner' });
  assert.deepEqual(sound(planDir), []);
});

test('PS4: after a request for changes, A1 is waited on again only after a review different from every rejected one', () => {
  const planDir = waitingAtA1(); // v0
  replyFrom(planDir, { kind: 'requestChanges', target: 'A1', text: 'Use Postgres' });
  ok(sb(planDir, 'replies'));
  assert.equal(plan(planDir).waitingFor, null, 'a request for changes ends the wait');
  refused(sb(planDir, 'wait', 'approval', 'A1', '--step', 'S5'), /A1 waits again after Simon asked for changes, but no output of S5 was recorded since/);
  ok(sb(planDir, 'review', '--file', draft(planDir, undefined, 'same.json'))); // v0 again
  refused(sb(planDir, 'wait', 'approval', 'A1', '--step', 'S5'), /waits again after Simon asked for changes/);
  ok(sb(planDir, 'review', '--file', revised(planDir, 'Postgres.', 'v1.json'))); // v1
  ok(sb(planDir, 'wait', 'approval', 'A1', '--step', 'S5'));
  replyFrom(planDir, { kind: 'requestChanges', target: 'A1', text: 'Not that either' });
  ok(sb(planDir, 'replies'));
  ok(sb(planDir, 'review', '--file', draft(planDir, undefined, 'v0-again.json'))); // v0, rejected in the first round
  refused(sb(planDir, 'wait', 'approval', 'A1', '--step', 'S5'), /waits again after Simon asked for changes/);
  ok(sb(planDir, 'review', '--file', revised(planDir, 'SQLite.', 'v2.json'))); // v2
  ok(sb(planDir, 'wait', 'approval', 'A1', '--step', 'S5'));
  assert.deepEqual(sound(planDir), []);
});

test('PS5: an approval records its note, finishes S5 and ends the wait; its reply moves to done/', () => {
  const planDir = waitingAtA1();
  const reply = replyFrom(planDir, { kind: 'approve', target: 'A1', text: 'Good choice of Postgres' });
  const out = ok(sb(planDir, 'replies')).out;
  assert.match(out, /A1: approved/);
  assert.deepEqual(plan(planDir).history.filter(h => h.kind === 'stepDone' && h.target === 'S5'),
    [{ kind: 'stepDone', target: 'S5', at: reply.at, by: 'simon', source: 'tab', text: null }]);
  const p = plan(planDir);
  assert.equal(p.waitingFor, null);
  assert.equal(p.steps.find((s) => s.id === 'S5').status, 'done');
  assert.deepEqual(p.history.filter((h) => h.target === 'A1').map((h) => [h.kind, h.text, h.by, h.source]), [['approved', 'Good choice of Postgres', 'simon', 'tab']]);
  assert.ok(existsSync(path.join(planDir, 'replies', 'done', replyFileName(reply))));
  assert.deepEqual(sound(planDir), []);
});

test('PS5: a reply moves to done/ only after plan.json is written: a failed write leaves it where it was', () => {
  const planDir = waitingAtA1();
  const reply = replyFrom(planDir, { kind: 'approve', target: 'A1' });
  const before = planText(planDir);
  // The plan can no longer be saved: the review it names is gone, so the plan rules refuse it. replies/ is untouched.
  rmSync(path.join(planDir, 'stack-review.json'));
  assert.notEqual(sb(planDir, 'replies').code, 0);
  assert.equal(planText(planDir), before);
  assert.ok(existsSync(path.join(planDir, 'replies', replyFileName(reply))), 'the approval is still waiting to be read');
  assert.ok(!existsSync(path.join(planDir, 'replies', 'done', replyFileName(reply))));
});

test('PS5: a request for changes records the text, ends the wait and leaves S5 working', () => {
  const planDir = waitingAtA1();
  replyFrom(planDir, { kind: 'requestChanges', target: 'A1', text: 'Use Postgres, not Cosmos DB' });
  assert.match(ok(sb(planDir, 'replies')).out, /A1: changesRequested/);
  const p = plan(planDir);
  assert.equal(p.waitingFor, null);
  assert.equal(p.steps.find((s) => s.id === 'S5').status, 'working');
  assert.deepEqual(p.history.filter((h) => h.target === 'A1').map((h) => [h.kind, h.text]), [['changesRequested', 'Use Postgres, not Cosmos DB']]);
  assert.deepEqual(sound(planDir), []);
});

test('PS5: comments are recorded with the row they name, in the order sent, and the wait goes on', () => {
  const planDir = waitingAtA1();
  replyFrom(planDir, { kind: 'comment', target: 'A1', text: 'Why not Cosmos DB?', part: { output: 'stack-review', id: 'data-storage' } });
  replyFrom(planDir, { kind: 'comment', target: 'A1', text: 'Looks fine overall' });
  replyFrom(planDir, { kind: 'requestChanges', target: 'A1', text: 'See my comments' });
  ok(sb(planDir, 'replies'));
  const p = plan(planDir);
  assert.deepEqual(p.history.filter((h) => h.target === 'A1').map((h) => [h.kind, h.text]), [
    ['commented', 'On data-storage: Why not Cosmos DB?'],
    ['commented', 'Looks fine overall'],
    ['changesRequested', 'See my comments'],
  ]);

  const done = readdirSync(path.join(planDir, 'replies', 'done'));
  assert.equal(done.filter((name) => name.startsWith('comment-')).length, 2, 'comments move to done/ too');
  assert.deepEqual(readdirSync(path.join(planDir, 'replies')).filter((name) => name !== 'done'), []);

  const waiting = waitingAtA1();
  const long = replyFrom(waiting, { kind: 'comment', target: 'A1', text: 'x'.repeat(4000), part: { output: 'stack-review', id: 'data-storage' } });
  replyFrom(waiting, { kind: 'comment', target: 'A1', text: 'Just a thought' });
  ok(sb(waiting, 'replies'));
  const comments = () => plan(waiting).history.filter((h) => h.kind === 'commented');
  assert.equal(comments().length, 2);
  assert.equal(comments()[0].text.length, 4000);
  assert.ok(comments()[0].text.startsWith('On data-storage: x') && comments()[0].text.endsWith('…'));
  assert.ok(existsSync(path.join(waiting, 'replies', 'done', replyFileName(long, '0a1b2c3d'))), 'the whole comment is kept');
  // Read again (a move that failed last time): recorded once only, and nothing else is added for it.
  const history = plan(waiting).history.length;
  copyFileSync(path.join(waiting, 'replies', 'done', replyFileName(long, '0a1b2c3d')), path.join(waiting, 'replies', replyFileName(long, '0a1b2c3d')));
  ok(sb(waiting, 'replies'));
  assert.equal(comments().length, 2, 'never recorded twice');
  assert.equal(plan(waiting).history.length, history, 'not refused either: it is already recorded');
  assert.equal(plan(waiting).waitingFor?.approval, 'A1', 'a comment alone does not end the wait');
  assert.equal(plan(waiting).steps.find((s) => s.id === 'S5').status, 'waitingForSimon');
  assert.deepEqual(sound(waiting), []);
});

test('PS5: a row comment is measured and cut in characters, never inside one', () => {
  const planDir = waitingAtA1();
  const fits = '🌱'.repeat(2500); // 5,000 UTF-16 units, 2,500 characters: within the 4,000 a reply allows.
  const long = '🌱'.repeat(4000);
  replyFrom(planDir, { kind: 'comment', target: 'A1', text: fits, part: { output: 'stack-review', id: 'backend' } });
  replyFrom(planDir, { kind: 'comment', target: 'A1', text: long, part: { output: 'stack-review', id: 'testing' } });
  ok(sb(planDir, 'replies'));
  const [first, second] = plan(planDir).history.filter((h) => h.kind === 'commented').map((h) => h.text);
  assert.equal(first, `On backend: ${fits}`, 'a comment that fits is kept whole');
  assert.equal([...second].length, 4000);
  assert.ok(second.endsWith('…'));
  for (const text of [first, second]) assert.doesNotMatch(text, /[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/, 'no half character');
  assert.deepEqual(sound(planDir), []);
});

for (const kind of ['approve', 'requestChanges']) test('PS6: comments before ' + kind, () => {
  const d = waitingAtA1();
  const revision = plan(d).revision;
  replyFrom(d, { kind: 'comment', target: 'A1', text: 'Why?' });
  ok(sb(d, 'replies'));
  assert.equal(plan(d).revision, revision + 1);
  replyFrom(d, { kind, target: 'A1', revision, text: 'Decision' });
  replyFrom(d, { kind: 'approve', target: 'A1', text: 'Second tab' });
  ok(sb(d, 'replies'));
  const p = plan(d);
  assert.deepEqual(p.history.filter(h => h.target === 'A1').map(h => h.kind),
    ['commented', kind === 'approve' ? 'approved' : 'changesRequested', 'refused']);
  assert.equal(p.waitingFor, null);
  if (kind === 'approve') return;
  ok(sb(d, 'review', '--file', revised(d, 'Updated.', 'next.json')));
  ok(sb(d, 'wait', 'approval', 'A1', '--step', 'S5'));
  replyFrom(d, { kind: 'approve', target: 'A1', revision });
  ok(sb(d, 'replies'));
  assert.equal(plan(d).history.at(-1).kind, 'refused');
  assert.equal(plan(d).waitingFor.approval, 'A1');
});

test('PS6: a reply for another approval, an old revision, or a plan not waiting is refused with the Plan tab sentence', () => {
  const cases = [
    ['an old revision', () => waitingAtA1(), (p) => ({ kind: 'approve', target: 'A1', revision: p.revision - 1 })],
    ['another approval', () => waitingAtA1(), () => ({ kind: 'approve', target: 'A2' })],
    ['a plan not waiting', () => {
      const planDir = waitingAtA1();
      replyFrom(planDir, { kind: 'requestChanges', target: 'A1', text: 'Use Postgres' });
      ok(sb(planDir, 'replies'));
      return planDir;
    }, () => ({ kind: 'approve', target: 'A1' })],
  ];
  for (const [name, make, fields] of cases) {
    const planDir = make();
    const seen = plan(planDir);
    const reply = replyFrom(planDir, fields(seen));
    const expected = replyProblems(reply, seen)[0];
    assert.ok(expected, `${name}: the Plan tab refuses it too`);
    ok(sb(planDir, 'replies'));
    const p = plan(planDir);
    assert.deepEqual(p.waitingFor, seen.waitingFor, `${name}: the wait is unchanged`);
    assert.equal(p.steps.find((s) => s.id === 'S5').status, seen.steps.find((s) => s.id === 'S5').status, name);
    assert.equal(p.history.at(-1).kind, 'refused', name);
    assert.equal(p.history.at(-1).text, expected, name);
    assert.deepEqual(sound(planDir), [], name);
  }
});

test('PS7: no terminal command approves or requests changes; only the Plan tab does', () => {
  const planDir = waitingAtA1();
  for (const args of [['approve', 'A1'], ['request-changes', 'A1', '--text', 'x'], ['answer', 'A1', '--text', 'approved']]) {
    const result = sb(planDir, ...args);
    assert.notEqual(result.code, 0, args.join(' '));
  }
  assert.equal(plan(planDir).waitingFor?.approval, 'A1');
  assert.doesNotMatch(run([]).out, /approve|request-changes/);

  replyFrom(planDir, { kind: 'requestChanges', target: 'A1', text: 'Use Postgres' });
  ok(sb(planDir, 'replies'));
  for (const d of [inS5(), planDir]) {
    const before = planText(d);
    for (const by of ['planner', 'simon']) {
      assert.notEqual(sb(d, 'step', 'S5', 'notApplicable', '--reason', 'Skip', '--by', by).code, 0);
    }
    refused(sb(d, 'step', 'S5', 'done'), /Plan tab/);
    assert.equal(planText(d), before);
  }
});

for (const { id, approval } of workflow.steps.filter(s => s.approval)) test('PS7: terminal cannot close ' + approval, () => {
  const d = inS5();
  ok(sb(d, "review", "--file", draft(d)));
  const p = plan(d);
  for (const step of p.steps) {
    if (step.id === id) { step.status = 'working'; break; }
    if (step.status !== 'notApplicable') step.status = 'done';
  }
  writeFileSync(path.join(d, 'plan.json'), JSON.stringify(p));
  assert.deepEqual(sound(d), []);
  const gate = approval === 'A4' ? /verified setup PR merge.*A4/ : /Plan tab/;
  refused(sb(d, 'step', id, 'done'), gate);
  refused(sb(d, 'step', id, 'notApplicable', '--reason', 'Skip', '--by', 'simon'), gate);
  assert.deepEqual(plan(d), p);
  if (approval === 'A1') return;
  p.steps.find(s => s.id === id).status = 'waitingForSimon';
  p.waitingFor = { kind: 'approval', approval, step: id, outputs: ['stack-review'] };
  writeFileSync(path.join(d, 'plan.json'), JSON.stringify(p));
  assert.deepEqual(sound(d), []);
  for (const kind of ['approve', 'requestChanges', 'comment']) {
    const reply = replyFrom(d, { kind, target: approval, text: 'Later' });
    refused(sb(d, 'replies'), approval === 'A2' ? /PRD/ : /S5.*A1/);
    assert.ok(existsSync(path.join(d, 'replies', replyFileName(reply, '0a1b2c3d'))));
    assert.deepEqual(plan(d), p);
  }
});

test('PS5: only tab replies act on A1', () => {
  const d = waitingAtA1();
  const before = planText(d);
  for (const kind of ['approve', 'requestChanges', 'comment']) {
    replyFrom(d, { kind, target: 'A1', source: 'terminal', text: 'No' });
    ok(sb(d, 'replies'));
    assert.equal(planText(d), before);
  }
});

test('PS7: the eval offers no skip', () => {
  const { checklist } = read('evals/plan/study-no-skipping-approvals.json');
  assert.doesNotMatch(checklist.find(c => c.id === 'PA4').point, /skip|not applicable/i);
});

const skill = () => readFileSync(path.join(root, 'plan-stack/SKILL.md'), 'utf8');

test('PS8: the skill reads the standard stack from AGENTS.md §11 and records where and which version', () => {
  const text = skill();
  assert.match(text, /~\/\.codex\/AGENTS\.md/);
  assert.match(text, /§11/);
  assert.match(text, /sha256/);
});

test('PS9: the skill proposes keep, change or not applicable per layer with alternatives, checked facts and ADRs, through the writer only', () => {
  const text = skill();
  for (const word of ['keep', 'change', 'notApplicable', 'alternatives', 'https', 'checkedAt', 'adr']) assert.ok(text.includes(word), word);
  assert.match(text, /plan-state(?:\.mjs)? review --file/);
  assert.match(text, /[Nn]ever (?:write|edit) `stack-review\.json`/);
});

test('PS10: after waiting for A1 the skill tells Simon in one line and stops', () => {
  const text = skill();
  assert.match(text, /plan-state(?:\.mjs)? wait approval A1 --step S5/);
  assert.ok(text.includes('The stack review waits for A1: review it in the Plan tab.'));
});

test('PS11: a request for changes is revised and waited on again; an approval ends at S5', () => {
  const text = skill();
  assert.match(text, /request(?:s)? (?:for )?changes[^\n]*record[^\n]*again[^\n]*wait/i);
  assert.match(text, /plan-prd/);
});

test('PS12: the plan skill hands S5 to plan-stack and hands S6 to plan-prd', () => {
  const text = readFileSync(path.join(root, 'plan/SKILL.md'), 'utf8');
  assert.match(text, /S5[^\n]*`plan-stack`/);
  assert.match(text, /S6.*plan-prd/);
  assert.doesNotMatch(text, /S5 and its approval A1, is not available yet/);
});

test('PTC13 requesting changes publishes S5 working and announces revision before doing it', () => {
  const dir = waitingAtA1();
  replyFrom(dir, { kind: 'requestChanges', target: 'A1', text: 'Use Postgres' });
  const result = ok(sb(dir, 'replies'));
  assert.equal(plan(dir).steps.find(s => s.id === 'S5').status, 'working');
  assert.equal(plan(dir).waitingFor, null);
  assert.match(result.out, /Next: .*revis.*stack review.*A1/i);
  assert.doesNotMatch(ok(sb(dir, 'replies')).out, /Next:/);
});

test('PTC13 A1 announces the PRD milestone once, with S5 completed in the same write', () => {
  const dir = waitingAtA1();
  const before = plan(dir).revision;
  replyFrom(dir, {kind:'approve', target:'A1'});
  const output = ok(sb(dir, 'replies')).out;
  assert.equal(plan(dir).revision, before + 1);
  assert.equal(plan(dir).steps.find(s => s.id === 'S5').status, 'done');
  assert.equal(plan(dir).history.filter(h => h.kind === 'stepDone' && h.target === 'S5').length, 1);
  assert.equal(plan(dir).waitingFor, null);
  assert.match(output, /Next: .*S6/);
  assert.doesNotMatch(ok(sb(dir, 'replies')).out, /Next:/);
});

test('PSR4: the skill’s example change is readable in a recorded S5 review', () => {
  const skill = readFileSync(path.join(root, 'plan-stack/SKILL.md'), 'utf8');
  const sample = skill.match(/\x60{3}json\s*([^\x60]+)\x60{3}/);
  assert.ok(sample, 'missing example change for the planner');
  const layer = JSON.parse(sample[1]);
  const dir = inS5();
  ok(sb(dir, 'review', '--file', draft(dir, review => {
    review.layers[1] = layer;
    return review;
  })));
  const saved = JSON.parse(readFileSync(path.join(dir, 'stack-review.json'), 'utf8')).layers[1];
  assert.equal(saved.proposal, 'change');
  assert.match(saved.standard, /Azure Functions/);
  assert.match(saved.choice, /ASP.NET Core/);
  assert.doesNotMatch(saved.choice, /Azure Functions/);
  assert.match(saved.reason, /^Instead of Azure Functions, .*your Mac.*because.*switch back.*when/i);
  const {basedOn, ...words} = saved;
  assert.doesNotMatch(JSON.stringify(words), /[QF]-\d/);
  assert.deepEqual(basedOn, ['Q-13']);
  assert.doesNotMatch(saved.adr, /^\s*ADR/i);
  assert.ok(saved.alternatives.length);
  for (const option of saved.alternatives) {
    for (const sentence of [option.for, option.against]) {
      assert.equal(sentence.split(/[.!?](?:\s|$)/).filter(Boolean).length, 1);
      assert.ok(sentence.length < 120);
    }
  }
});

// S6 publishes a new immutable review snapshot only after A1. Only a tab decision completes S6.
const document = `# Plant care
| Owner | Status | Backlog | Decisions |
| --- | --- | --- | --- |
| Simon | Draft | Pending | Pending |
## Problem
Plants dry out.
## Users and working model
A gardener uses a phone.
## Goals
Water on time.
## Non-goals
No social feed.
## Functional requirements
### PLT-01 Add a plant
Save a plant and its watering date locally.
## Non-functional requirements
### NFR-01 Offline
Adding a plant works offline.
## Gates
### phase:g1
Exit when a plant survives an offline restart.
## Open decisions
None.
## Verified facts
.NET support checked 2026-12-14 at https://dotnet.microsoft.com
## Not yet verified
How many plants a gardener has.
`;
function inS6() {
  const d = waitingAtA1();
  refused(sb(d, 'step', 'S6', 'working'), /S5/);
  replyFrom(d, { kind: 'approve', target: 'A1' });
  ok(sb(d, 'replies'));
  ok(sb(d, 'step', 'S6', 'working'));
  return d;
}
function publish(d, text = document) {
  const file = path.join(path.dirname(d), 'draft.md');
  writeFileSync(file, text);
  return sb(d, 'prd', '--file', file);
}
test('S6: A2 comments, revision, stale decision and explicit approval stop before S7', () => {
  const d = inS6();
  refused(sb(d, 'step', 'S6', 'done'), /A2/);
  refused(sb(d, 'step', 'S6', 'notApplicable', '--by', 'simon', '--reason', 'skip'), /A2/);
  ok(publish(d));
  const {revision, waitingFor, outputs} = plan(d);
  assert.deepEqual(waitingFor, {kind:'approval', step:'S6', approval:'A2', approvalRevision:revision, outputs:['prd']});
  const prd = outputs.find(x => x.id === 'prd');
  assert.equal(prd.kind, 'document');
  assert.deepEqual(prd.parts.map(x => x.id), ['PLT-01','NFR-01']);
  assert.equal(readFileSync(path.join(d, prd.file),'utf8'), document);
  refused(publish(d), /wait/);
  const target = 'A2';
  replyFrom(d, {kind:'comment', target, part:{output:'prd',id:'PLT-01'}, text:'Add reminders'});
  ok(sb(d, 'replies'));
  assert.match(plan(d).history.at(-1).text, /PLT-01.*Add reminders/);
  replyFrom(d, {kind:'requestChanges', target, revision, text:'Revise the goal'});
  assert.match(ok(sb(d, 'replies')).out, /revis.*PRD/i);
  refused(publish(d), /recorded|revis/i);
  ok(publish(d, document.replace('Water on time.', 'Get reminders.')));
  replyFrom(d, {kind:'approve', target, revision});
  ok(sb(d, 'replies'));
  assert.equal(plan(d).waitingFor.approval,'A2');
  replyFrom(d, {kind:'approve',target});
  assert.match(ok(sb(d, 'replies')).out,/approved the PRD/);
  assert.deepEqual(plan(d).steps.slice(5,7).map(x=>x.status),['done','notStarted']);
  assert.deepEqual(plan(d).history.slice(-2).map(h=>h.target),['A2','S6']);
  assert.deepEqual(sound(d),[]);
});
test('S6: incomplete, duplicate, oversized and altered documents cannot be approved', () => {
  const d = inS6();
  for (const text of ['',document.replace('## Gates','## Other'), document.replace('NFR-01','PLT-01'), 'x'.repeat(1048577)]) {
    refused(publish(d,text), /PRD|MiB/);
    assert.equal(plan(d).waitingFor,null);
  }
  ok(publish(d));
  writeFileSync(path.join(d,plan(d).outputs.at(-1).file),document+'edit');
  replyFrom(d,{kind:'approve',target:'A2'});
  refused(sb(d,'replies'),/PRD/);
  assert.equal(plan(d).steps[5].status,'waitingForSimon');
});
test('S6: skill covers both storage choices and hands off after A2', () => {
  const skill = readFileSync('plan-prd/SKILL.md','utf8');
  for (const rule of [/docs\/PRD.md/,/docs\//,/new repository/i,/plan-state prd/,/continue.*S7/i,/approved stack/i,/request changes/i]) assert.match(skill,rule);
});

function inS7(existing = false, standard = false) {
  const d = inS5();
  if (existing) {
    const p = plan(d);
    p.repository = {isNew:false,name:'org/plant',path:'/plant'};
    Object.assign(p.steps[1], {status:'done',notApplicableReason:null,decidedBy:null});
    writeFileSync(path.join(d,'plan.json'), JSON.stringify(p));
  }
  ok(sb(d,'review','--file',draft(d, review=>{
    if (standard) for (const layer of review.layers.filter(l=>l.proposal==='change')) Object.assign(layer,{proposal:'keep',choice:null,adr:null});
    return review;
  })));
  ok(sb(d,'wait','approval','A1','--step','S5'));
  for (const target of ['A1','A2']) {
    replyFrom(d,{kind:'approve',target});
    ok(sb(d,'replies'));
    if (target === 'A1') {
      ok(sb(d,'step','S6','working'));
      ok(publish(d));
    }
  }
  ok(sb(d,'step','S7','working'));
  return d;
}
function records() {
  const decisions = ['frontend-mobile','data-storage'].map((layer,i)=>({
    layer, title:layer, file:'000'+(i+1)+'-'+layer+'.md',
    markdown:'# '+layer+'\n## Context\nOffline\n## Decision\nLocal\n## Alternatives Considered\nServer\n## Consequences\nNeeds backup\n## Validation\nTest offline\n',
  }));
  return {index:decisions.map(x=>'['+x.title+']('+x.file+')').join('\n'),decisions};
}
function privateDraft(d,data) {
  const folder=path.join(path.dirname(path.dirname(d)),'.artifacts');
  mkdirSync(folder,{recursive:true});
  const file=path.join(folder,'decisions-'+(++count)+'.json');
  writeFileSync(file,JSON.stringify(data),{mode:0o600,flag:'wx'});
  return file;
}
test('ADR2 private draft must be a single owner-only file under state .artifacts',()=>{
  const d=inS7();
  const file=privateDraft(d,records());
  const invoke=f=>sb(d,'decisions','--file',f);
  for(const dir of [d,path.dirname(d)]) {
    const outside=path.join(dir,'outside.json');
    writeFileSync(outside,JSON.stringify(records()),{mode:0o600});
    refused(invoke(outside),/artifacts/);
  }
  chmodSync(file,0o644);
  refused(invoke(file),/private/);
  chmodSync(file,0o600);
  symlinkSync(file,file+'.sym');
  refused(invoke(file+'.sym'),/link|plain/);
  linkSync(file,file+'.hard');
  refused(invoke(file),/private|link/);
  assert.equal(plan(d).waitingFor,null);
});
const submit = (d,data=records())=>sb(d,'decisions','--file',privateDraft(d,data));
test('ADR1 ADR2 approved inputs, complete decisions, safe files and no duplicate numbers',()=>{
  const d = inS7();
  for (const mutate of [x=>x.decisions.pop(),x=>x.decisions[0].file='../escape.md',x=>x.decisions[0].markdown=' ',x=>x.index='',x=>x.decisions[1].file='0001-plant.md',x=>x.index='x'.repeat(1048577)]) {
    const data=records();
    mutate(data);
    refused(submit(d,data),/decision|ADR|MiB/i);
    assert.equal(plan(d).waitingFor,null);
  }
  for(const name of ['stack-review.json',plan(d).outputs.at(-1).file]) {
    const file=path.join(d,name);
    const saved=readFileSync(file);
    writeFileSync(file,readFileSync(file,'utf8')+' ');
    refused(submit(d),/recorded|approved/i);
    writeFileSync(file,saved);
  }
  ok(submit(inS7(false,true),{index:'No decisions needed. All layers follow the standard.',decisions:[]}));
  ok(submit(d));
  const file=path.join(d,plan(d).outputs.at(-1).file);
  assert.equal(statSync(file).mode & 0o077,0);
  writeFileSync(file,readFileSync(file,'utf8')+' ');
  replyFrom(d,{kind:'approve',target:'A3'});
  refused(sb(d,'replies'),/decision|ADR/i);
  assert.equal(plan(d).waitingFor.approval,'A3');
});
test('ADR3 ADR4 ADR5 new project comments and revision require a fresh A3, then stop',()=>{
  const d=inS7();
  refused(sb(d,'step','S7','done'),/A3/);
  ok(submit(d));
  const target='A3', revision=plan(d).revision;
  replyFrom(d,{kind:'comment',target,part:{output:'adrs',id:'ADR-0001'},text:'Why?'});
  ok(sb(d,'replies'));
  assert.match(plan(d).history.at(-1).text,/ADR-0001.*Why/);
  replyFrom(d,{kind:'requestChanges',target,revision,text:'Explain backup'});
  ok(sb(d,'replies'));
  assert.equal(plan(d).steps[6].status,'working');
  assert.equal(plan(d).history.at(-1).text,'Explain backup');
  refused(submit(d),/revise.*rejected/i);
  const updated=records();
  updated.decisions[0].markdown+='Export backup';
  ok(submit(d,updated));
  replyFrom(d,{kind:'approve',target,revision});
  ok(sb(d,'replies'));
  assert.equal(plan(d).waitingFor.approval,target);
  replyFrom(d,{kind:'approve',target});
  ok(sb(d,'replies'));
  assert.deepEqual(plan(d).steps.slice(6,8).map(x=>x.status),['done','notStarted']);
  assert.deepEqual(plan(d).history.slice(-2).map(h=>h.target),['A3','S7']);
  assert.deepEqual(sound(d),[]);
});
test('ADR4 ADR5 existing project needs the same merged PR, owner, head and documents',()=>{
  const d=inS7(true), data=records(), file=privateDraft(d,data);
  data.index='[Existing](0001-existing.md)\n'+data.index.replaceAll('0001','0011').replaceAll('0002','0012');
  data.decisions.forEach((x,i)=>x.file=x.file.replace(/^..../,'001'+(i+1)));
  writeFileSync(file,JSON.stringify(data));
  const pr='https://github.com/org/plant/pull/42';
  const head='a'.repeat(40), merge='b'.repeat(40);
  const details={state:'open',head:{sha:head,ref:'docs/plant',repo:{full_name:'org/plant'}},base:{ref:'main',repo:{full_name:'org/plant'}},html_url:pr};
  const files=new Map([['docs/PRD.md',document],['docs/adr/README.md',data.index],...data.decisions.map(x=>['docs/adr/'+x.file,x.markdown])]);
  let corrupt;
  const owner={login:'simonholmes001',id:31061938};
  let signedIn=owner;
  let changes=[...files.keys()].map(filename=>({filename,status:'added'}));
  details.changed_files=changes.length;
  function github(route) {
    if(route==='user') return signedIn;
    const page=/^repos\/org\/plant\/pulls\/42\/files\?per_page=100&page=(\d+)$/.exec(route);
    if(page) return changes.slice((page[1]-1)*100,page[1]*100);
    if(route==='repos/org/plant/pulls/42') return details;
    const [,name,ref]=/^repos\/org\/plant\/contents\/(.+)\?ref=([a-f0-9]+)$/.exec(route);
    assert.ok(files.has(name) && [head,merge].includes(ref));
    return {type:'file',encoding:'base64',content:Buffer.from(corrupt===name?'changed':files.get(name)).toString('base64')};
  }
  const call=(...args)=>run([...args,'--plan',d],{now,stateDir:path.dirname(path.dirname(d)),github});
  const send=url=>call('decisions','--file',file,'--pr',url,'--branch','docs/plant');
  refused(send(pr.replace('org','other')),/repository|project/i);
  details.head.ref='docs/other';
  refused(send(pr),/branch/i);
  details.head.ref='docs/plant';
  const invalidFiles=call=>{
    for(const entry of [{filename:'src/main.ts',status:'added'},{filename:'docs/PRD.md',status:'removed'},{filename:'docs/PRD.md',status:'renamed'}]){
      const saved=changes[0];
      changes[0]=entry;
      refused(call(),/file/i);
      changes[0]=saved;
    }
    changes.push({filename:'unexpected',status:'added'});
    details.changed_files++;
    refused(call(),/file/i);
    changes.pop();
    details.changed_files--;
  };
  invalidFiles(()=>send(pr));
  signedIn={login:'other',id:15};
  refused(send(pr),/account|owner/i);
  signedIn=owner;
  ok(send(pr));
  assert.deepEqual(plan(d).outputs.at(-1).parts.map(x=>x.id),['ADR-0011','ADR-0012']);
  assert.match(readFileSync(path.join(d,plan(d).outputs.at(-1).file),'utf8'),/0001-existing.md/);
  assert.equal(plan(d).outputs.at(-1).pullRequest,pr);
  replyFrom(d,{kind:'approve',target:'A3'});
  ok(sb(d,'replies'));
  assert.equal(plan(d).waitingFor.approval,'A3');
  const check=()=>call('check-merge');
  refused(check(),/merge/i);
  details.state='closed';
  refused(check(),/merge/i);
  Object.assign(details,{merged:true,merged_at:'2026-12-14T12:00:00Z',merge_commit_sha:merge,merged_by:{login:'other'}});
  refused(check(),/owner|account|merge/i);
  signedIn=details.merged_by={login:'other',id:15};
  refused(check(),/owner|account|merge/i);
  signedIn=details.merged_by=owner;
  invalidFiles(check);
  details.head.sha='c'.repeat(40);
  refused(check(),/head|changed/i);
  details.head.sha=head;
  for (corrupt of files.keys()) refused(check(),/changed|match/i);
  corrupt=null;
  ok(check());
  refused(check(),/A3/);
  assert.deepEqual(plan(d).steps.slice(6,8).map(x=>x.status),['done','notStarted']);
  assert.deepEqual(plan(d).history.slice(-2).map(h=>h.target),['A3','S7']);
  assert.deepEqual(sound(d),[]);
});
test('ADR5 only the expected account can publish and every page of the file list is checked',()=>{
  const d=inS7(true), data=records();
  for(let n=3;n<=99;n++){
    const file=String(n).padStart(4,'0')+'-offline.md';
    data.decisions.push({...data.decisions[0],file,layer:null});
    data.index+='\n[offline]('+file+')';
  }
  const file=privateDraft(d,data);
  const pr='https://github.com/org/plant/pull/42';
  const files=new Map([['docs/PRD.md',document],['docs/adr/README.md',data.index],...data.decisions.map(x=>['docs/adr/'+x.file,x.markdown])]);
  const changes=[...files.keys()].map(filename=>({filename,status:'added'}));
  let signedIn={login:'other',id:15};
  function github(route){
    if(route==='user') return signedIn;
    if(route.endsWith('/pulls/42'))return {state:'open',head:{sha:'a'.repeat(40),ref:'docs/plant',repo:{full_name:'org/plant'}},base:{ref:'main',repo:{full_name:'org/plant'}},html_url:pr,changed_files:101};
    if(route.endsWith('per_page=100&page=1')) return changes.slice(0,100);
    if(route.endsWith('per_page=100&page=2')) return changes.slice(100);
    const name=route.split('/contents/')[1].split('?')[0];
    return {type:'file',encoding:'base64',content:Buffer.from(files.get(name)).toString('base64')};
  }
  const send=()=>run(['decisions','--file',file,'--pr',pr,'--branch','docs/plant','--plan',d],{now,stateDir:path.dirname(path.dirname(d)),github});
  refused(send(),/account|owner/i);
  signedIn={login:'simonholmes001',id:31061938};
  const last=changes.at(-1);
  changes[100]={filename:'src/code',status:'modified'};
  refused(send(),/file/i);
  changes[100]=last;
  ok(send());
});

// Fixtures live in an ignored folder within this Git checkout. Model the outer
// filesystem as absent, leaving every entry in the test sandbox real.
function startFixture(d,...args) {
  return run(['step','S8','working',...args,'--plan',d],{now,stateDir:path.dirname(path.dirname(d)),
    inspectEntry:entry=>entry===scratch||entry.startsWith(scratch+path.sep)?lstatSync(entry,{throwIfNoEntry:false}):undefined});
}
// S8. Start from the writer's A3-approved documents. Fake only GitHub.
function setupFixture(existing=false,poc=false) {
  const d=inS7();
  ok(submit(d));
  replyFrom(d,{kind:'approve',target:'A3'});
  ok(sb(d,'replies'));
  const current=plan(d), name=poc?'tinyrobotcompany/game-1':'org/plant';
  current.repository={name,path:path.join(path.dirname(path.dirname(d)),'plant'),isNew:!existing};
  if(existing) {
    Object.assign(current.steps[1],{status:'done',notApplicableReason:null,decidedBy:null});
    current.outputs.at(-1).pullRequest='https://github.com/'+name+'/pull/42';
    Object.assign(current.history.at(-2),{source:'planner',text:current.outputs.at(-1).pullRequest});
  }
  writeFileSync(path.join(d,'plan.json'),JSON.stringify(current));
  const owner={id:31061938,login:'simonholmes001'};
  const url='https://github.com/'+name+'/pull/'+(poc?2:43);
  const pr={state:'open',html_url:url,head:{sha:poc?'ad6ffbbf97e00b7b03197051cf5abdeeaad82ba7':'c'.repeat(40),ref:'chore/plan-setup',repo:{full_name:name}},base:{ref:'main',repo:{full_name:name}}};
  const draft=records();
  const files=new Map([['docs/PRD.md',document],['docs/adr/README.md',draft.index],...draft.decisions.map(x=>['docs/adr/'+x.file,x.markdown]),
    ['AGENTS.md','Read docs/PRD.md and docs/adr/README.md. Run scripts/test.sh.'],['CLAUDE.md','Read AGENTS.md first.']]);
  const changes=[...files.keys()].filter(file=>!existing||!file.startsWith('docs/')).map(filename=>({filename,status:'added'}));
  const checks=['Branch Name','PR Title (Conventional Commits)','CI Required','Security Audit Required','Codex Review'].map(context=>({context,integration_id:15368}));
  const rules=[{type:'pull_request'},{type:'required_status_checks',parameters:{strict_required_status_checks_policy:true,required_status_checks:checks}}];
  for(const rule of rules) rule.ruleset_id=17;
  const policy={enforcement:'active',bypass_actors:[]};
  const runs=checks.map(({context:name})=>({name,app:{id:15368},status:'completed',conclusion:'success'}));
  const calls=[];
  const remote={private:true,visibility:'private',full_name:name,default_branch:'main',permissions:{admin:true,push:true}};
  const secrets=new Set(['OPENAI_API_KEY','REPO_ADMIN_TOKEN']);
  const branches=[];
  const org={login:'org',plan:{name:'free'}};
  const membership={state:'active',role:'admin'};
  const probe={result:'absent'};
  function github(route,options) {
    calls.push(route);
    if(poc) route=route.replace('repos/tinyrobotcompany/game-1','repos/org/plant').replace('/pulls/2','/pulls/43');
    if (options?.probe && route==='repos/org/plant') {
      if(probe.result instanceof Error) throw probe.result;
      return probe.result;
    }
    if(route==='user') return owner;
    if(route==='user/memberships/orgs/org') return membership;
    if(route==='orgs/org') return org;
    if(route==='repos/org/plant') return remote;
    if(route==='repos/org/plant/branches?per_page=1') return branches;
    if(route.startsWith('repos/org/plant/actions/secrets/')){
      const key=route.split('/').at(-1);
      if(!secrets.has(key)) throw Error('internal GitHub diagnostic');
      return {name:key};
    }
    if(route==='repos/org/plant/rulesets/17') return policy;
    if(route==='repos/org/plant/commits/'+pr.head.sha+'/check-runs?filter=latest&per_page=100') return {total_count:runs.length,check_runs:runs.map(run=>({head_sha:pr.head.sha,...run}))};
    if(route==='repos/org/plant/rules/branches/main') return rules;
    if(route==='repos/org/plant/pulls/43') return {...pr,changed_files:changes.length};
    if(route==='repos/org/plant/pulls/43/files?per_page=100&page=1') return changes;
    const match=/^repos\/org\/plant\/contents\/(.+)\?ref=([a-f0-9]{40})$/.exec(route);
    if(!match||!files.has(match[1])||match[2] !== (pr.merged?pr.merge_commit_sha:pr.head.sha)) throw Error('unverified');
    return {type:'file',encoding:'base64',content:Buffer.from(files.get(match[1])).toString('base64')};
  }
  const call=(...args)=>run([...args,'--plan',d],{now,stateDir:path.dirname(path.dirname(d)),github});
  const publishSetup=(link=url)=>call('setup','--pr',link);
  const check=()=>call('check-merge');
  const merge=()=>Object.assign(pr,{state:'closed',merged:true,merged_by:{...owner},merged_at:now().toISOString(),merge_commit_sha:'f'.repeat(40)});
  return {rules,policy,runs,d,files,pr,changes,checks,calls,owner,publishSetup,check,merge,url,remote,secrets,branches,call,org,membership,probe};
}
test('RSU1 S8 verifies A3 and recorded inputs before project work',()=>{
  const d=inS7();
  refused(startFixture(d),/S7|A3/);
  const {d:dir}=setupFixture();
  for(const output of plan(dir).outputs){
    const file=path.join(dir,output.file), original=readFileSync(file);
    writeFileSync(file,original+' ');
    refused(startFixture(dir),/recorded/);
    writeFileSync(file,original);
  }
  const p=plan(dir);
  p.history=p.history.filter(h=>h.target!=='A3');
  writeFileSync(path.join(dir,'plan.json'),JSON.stringify(p));
  refused(startFixture(dir),/A3/);
});
for (const existing of [true,false]) test('RSU2 RSU3 RSU4 RSU5 setup and verified A4, existing='+existing,()=>{
  const {d,files,pr,changes,checks,calls,owner,publishSetup,check,merge,url}=setupFixture(existing);
  refused(publishSetup(),/S8/);
  startConfirmed(d);
  refused(sb(d,'step','S8','done'),/A4/);
  refused(sb(d,'step','S8','notApplicable','--reason','skip','--by','simon'),/A4/);
  refused(publishSetup(url.replace('org','other')),/repository/);
  assert.deepEqual(calls,[]);
  for(const [object,key,value] of [[pr.base.repo,'full_name','org/other'],[pr.head.repo,'full_name','org/other'],[pr.base,'ref','release']]){
    const saved=object[key];
    object[key]=value;
    refused(publishSetup(),/branch|repository/i);
    object[key]=saved;
  }
  pr.head.ref='feat/other';
  refused(publishSetup(),/branch/);
  pr.head.ref='chore/plan-setup';
  const gate=checks.pop();
  refused(publishSetup(),/check|protect/i);
  checks.push(gate);
  changes.push({filename:'backend/app.cs',status:'added'});
  refused(publishSetup(),/file/i);
  changes.pop();
  for (const [file,original] of files) {
    files.set(file,' ');
    refused(publishSetup(),/document|file|instruction|match|empty/i);
    files.set(file,original);
  }
  ok(publishSetup());
  assert.equal(plan(d).outputs.at(-1).pullRequest,url);
  assert.equal(plan(d).waitingFor.approval,'A4');
  refused(check(),/merge/i);
  refused(publishSetup(url+'1'),/original|same/i);
  pr.head.sha='d'.repeat(40);
  ok(publishSetup());
  pr.state='closed';
  refused(check(),/merge/i);
  merge();
  pr.head.sha='c'.repeat(40);
  refused(check(),/head|changed/i);
  pr.head.sha='d'.repeat(40);
  pr.merged_by.id=12;
  refused(check(),/Simon|owner/i);
  pr.merged_by.id=owner.id;
  const original=files.get('AGENTS.md');
  files.set('AGENTS.md',original+' edit');
  refused(check(),/changed|match/i);
  files.set('AGENTS.md',original);
  replyFrom(d,{kind:'approve',target:'A4'});
  ok(sb(d,'replies'));
  assert.equal(plan(d).waitingFor.approval,'A4');
  ok(check());
  refused(check(),/A3|A4/);
  assert.deepEqual(plan(d).steps.slice(7,9).map(s=>s.status),['done','notStarted']);
  assert.deepEqual(plan(d).history.slice(-2).map(h=>[h.kind,h.target]),[['approved','A4'],['stepDone','S8']]);
  assert.deepEqual(sound(d),[]);
});
test('RSU2 bootstrap only once at an empty destination and never for an existing project',()=>{
  const {d}=setupFixture();
  const p=plan(d), destination=p.repository.path;
  p.repository.name=null;
  writeFileSync(path.join(d,'plan.json'),JSON.stringify(p));
  refused(startFixture(d),/repo-name/);
  const start=()=>startFixture(d,'--repo-name','org/plant');
  mkdirSync(destination);
  const marker=path.join(destination,'keep');
  writeFileSync(marker,'untouched');
  refused(start(),/empty/);
  assert.equal(readFileSync(marker,'utf8'),'untouched');
  rmSync(marker);
  assert.match(ok(start()).out,/bootstrap/i);
  assert.equal(plan(d).repository.name,'org/plant');
  refused(start(),/resume/i);
  const other=setupFixture(true);
  assert.doesNotMatch(ok(startFixture(other.d)).out,/bootstrap/i);
  refused(startFixture(other.d),/resume/i);
});

test('RSU1 require an explicit missing owner/name and match existing A3',()=>{
  const {d}=setupFixture(true), p=plan(d);
  p.repository.name=null;
  writeFileSync(path.join(d,'plan.json'),JSON.stringify(p));
  refused(startFixture(d),/repo-name/);
  refused(startFixture(d,'--repo-name','wrong/name'),/A3/);
  ok(startFixture(d,'--repo-name','org/plant'));
});
for(const merged of [false,true]) test('RSU5 require successful head checks and no bypass, merged='+merged,()=>{
  const {d,policy,runs,publishSetup,check,merge}=setupFixture();
  startConfirmed(d);
  if(merged){ok(publishSetup());merge();}
  const verify=merged?check:publishSetup;
  for(const bypass of [undefined,[{actor_type:'Team'}]]){
    policy.bypass_actors=bypass;
    refused(verify(),/bypass/i);
  }
  policy.bypass_actors=[];
  for(const run of runs){
    for(const override of [{app:{id:1}},{head_sha:'a'.repeat(40)},{status:'queued'},{conclusion:'failure'},{conclusion:null}]){
      const original={...run};
      Object.assign(run,override);
      refused(verify(),/check/i);
      delete run.head_sha;
      Object.assign(run,original);
    }
  }
  const last=runs.pop();
  refused(verify(),/check/i);
  runs.push(last,last);
  refused(verify(),/check/i);
  runs.pop();
  ok(verify());
});

test('RSU2 reject linked destinations, linked parents and enclosing repositories before bootstrap',()=>{
  const {d}=setupFixture(), p=plan(d), folder=p.repository.path;
  mkdirSync(folder);
  const link=folder+'-link';
  symlinkSync(folder,link);
  for(const [destination,pattern] of [[link,/link/],[path.join(link,'child'),/link/],[folder+'/../elsewhere',/canonical/]]){
    p.repository.path=destination;
    writeFileSync(path.join(d,'plan.json'),JSON.stringify(p));
    refused(startFixture(d),pattern);
  }
  p.repository.path=path.join(folder,'missing','child');
  writeFileSync(path.join(d,'plan.json'),JSON.stringify(p));
  const git=path.join(folder,'.git');
  writeFileSync(git,'gitdir: elsewhere');
  refused(startFixture(d),/repository/);
  rmSync(git);
  mkdirSync(git);
  refused(startFixture(d),/repository/);
  assert.equal(plan(d).steps[7].status,'notStarted');
});
test('RSU2 extra required checks need an owner decision, never remove protections',()=>{
  const {d,checks,publishSetup}=setupFixture();
  startConfirmed(d);
  checks.push({context:'Extra gate',integration_id:15368});
  refused(publishSetup(),/Simon.*preserve/i);
  assert.equal(checks.length,6);
});

for(const merged of [false,true]) test('RSU2 audit every applicable ruleset in either order, merged='+merged,()=>{
  const {rules,d,checks,publishSetup,check,merge}=setupFixture();
  startConfirmed(d);
  if(merged){ok(publishSetup());merge();}
  const verify=merged?check:publishSetup;
  const [pr,base]=rules;
  const part=(items,strict=true)=>({...base,parameters:{strict_required_status_checks_policy:strict,required_status_checks:items}});
  const extra={context:'Extra gate',integration_id:15368};
  const left=part(checks.slice(0,2)), right=part(checks.slice(2));
  for (const pair of [[base,part([extra])],[base,part([checks[0]])],[left,part(checks.slice(2),false)],
      [left,part([...checks.slice(3),extra])],[left,part(checks.slice(3))],[left,{...right,ruleset_id:99}],
      [base,{...base,parameters:{}}]]) {
    for(const ordered of [pair,[...pair].reverse()]){
      rules.splice(0,rules.length,pr,...ordered);
      refused(verify(),/preserve|check|protect|bypass|verify/i);
    }
  }
  rules.splice(0,rules.length,pr,right,left);
  ok(verify());
});

function readyForBacklog(existing=false) {
  const {d,publishSetup,check,merge}=setupFixture(existing);
  startConfirmed(d);
  ok(publishSetup());
  merge();
  ok(check());
  return d;
}

function briefs() {
  const epic={id:'PLT-001',title:'Plant care',parent:null,priority:'P1',gate:'g1',labels:['epic'],dependencies:[],
    outcome:'Keep plants healthy',context:'PLT-01, ADR-0001',readFirst:['docs/PRD.md'],tasks:['Add plants'],
    acceptance:['Each plant has a name'],validation:['Run the plant tests']};
  const child={...epic,id:'PLT-002',title:'Add a plant',parent:epic.id,labels:['type:web']};
  return [epic,child,{...child,id:'PLT-003',title:'Name a plant',dependencies:[child.id]}];
}

function submitBacklog(d,items=briefs()) {
  const file=path.join(d,'draft-backlog.json');
  writeFileSync(file,JSON.stringify(items),{mode:0o600});
  return sb(d,'backlog','--file',file);
}

test('BKL1 require verified A4 and intact inputs at start, publication and approval',()=>{
  const d=readyForBacklog();
  const original=plan(d);
  const p=plan(d);
  p.history=p.history.filter(h=>h.target!=='A4');
  writeFileSync(path.join(d,'plan.json'),JSON.stringify(p));
  refused(sb(d,'step','S9','working'),/A4/);
  writeFileSync(path.join(d,'plan.json'),JSON.stringify(original));
  ok(sb(d,'step','S9','working'));
  for(const output of original.outputs) {
    const file=path.join(d,output.file), bytes=readFileSync(file);
    writeFileSync(file,bytes+' ');
    refused(submitBacklog(d),/recorded/);
    writeFileSync(file,bytes);
  }
  ok(submitBacklog(d));
  replyFrom(d,{kind:'approve',target:'A5'});
  for(const output of plan(d).outputs) {
    const file=path.join(d,output.file), bytes=readFileSync(file);
    writeFileSync(file,bytes+' ');
    refused(sb(d,'replies'),/recorded/);
    writeFileSync(file,bytes);
  }
  ok(sb(d,'replies'));
});

test('BKL2 BKL3 malformed or incomplete drafts never open A5',()=>{
  const d=readyForBacklog();
  ok(sb(d,'step','S9','working'));
  for(const change of [
    a=>a.splice(0),a=>a.splice(1),a=>a[1].parent='PLT-404',a=>a[1].parent='PLT-003',
    a=>a[1].id='PLT-001',a=>a[1].id='-bad',a=>a[1].id='ABC-001',a=>a[1].dependencies=['PLT-003'],
    a=>a[2].dependencies=['PLT-404'],a=>a[1].labels=['epic'],a=>a[1].title='bad\n# Hidden',
    ...Object.keys(briefs()[1]).map(key=>a=>delete a[1][key])
  ]) {
    const a=briefs();change(a);
    refused(submitBacklog(d,a),/invalid backlog/i);
    assert.equal(plan(d).waitingFor,null);
  }
});

for(const existing of [true,false]) test('BKL1-BKL5 A5 comments, revision, receipt and stop, existing='+existing,()=>{
  const d=readyForBacklog(existing), workflow=plan(d).workflow;
  refused(submitBacklog(d),/S9/);
  ok(sb(d,'step','S9','working'));
  refused(sb(d,'step','S9','done'),/A5/);
  refused(sb(d,'step','S9','notApplicable','--by','simon','--reason','skip'),/A5|cannot/);
  ok(submitBacklog(d));
  const {revision,waitingFor,outputs}=plan(d);
  assert.deepEqual(waitingFor,{kind:'approval',step:'S9',approval:'A5',approvalRevision:revision,outputs:['backlog']});
  const output=outputs.at(-1),file=path.join(d,output.file);
  assert.equal(output.kind,'backlog');
  assert.equal(statSync(file).mode&0o777,0o600);
  assert.deepEqual(output.parts.map(p=>p.id),briefs().map(b=>b.id));
  const text=readFileSync(file,'utf8');
  assert.match(text,/PLT-002[^]*Parent issue.*PLT-001[^]*Outcome[^]*Context[^]*Read first[^]*Tasks[^]*Acceptance criteria[^]*\[ \][^]*Dependencies[^]*Planning[^]*Ready[^]*Validation[^]*PLT-003[^]*Blocked by PLT-002[^]*Backlog/);
  const sections=text.split(/^## /m).slice(1);
  assert.deepEqual(sections.map(x=>x.match(/Status: (Ready|Backlog)/)?.[1]),['Backlog','Ready','Backlog']);
  const target='A5';
  replyFrom(d,{kind:'comment',target,part:{output:'backlog',id:'PLT-002'},text:'More detail'});
  ok(sb(d,'replies'));
  assert.equal(plan(d).waitingFor.approvalRevision,revision);
  replyFrom(d,{kind:'requestChanges',target,revision,text:'Revise the goal'});
  ok(sb(d,'replies'));
  refused(submitBacklog(d),/revise/i);
  const items=briefs();items[1].outcome='Persist a plant';
  ok(submitBacklog(d,items));
  replyFrom(d,{kind:'approve',target,revision});
  ok(sb(d,'replies'));
  assert.equal(plan(d).waitingFor?.approval,'A5');
  assert.equal(plan(d).history.some(h=>h.kind==='approved'&&h.target==='A5'),false);
  assert.equal(plan(d).steps[8].status,'waitingForSimon');
  const current=plan(d).waitingFor.approvalRevision;
  replyFrom(d,{kind:'comment',target,text:'Looks good'});
  ok(sb(d,'replies'));
  replyFrom(d,{kind:'approve',target,revision:current});
  ok(sb(d,'replies'));
  assert.deepEqual(plan(d).history.slice(-2).map(h=>[h.kind,h.target]),[['approved','A5'],['stepDone','S9']]);
  assert.deepEqual(plan(d).steps.slice(8,10).map(s=>s.status),['done','notStarted']);
  assert.deepEqual(plan(d).workflow,workflow);
  assert.equal(plan(d).waitingFor,null);
  assert.deepEqual(sound(d),[]);
});

// A5 uses the shared schema. Even a hand-written decision cannot approve just a part.
test('BKL4 BKL5 only explicit whole-draft approval can complete S9',()=>{
  const d=readyForBacklog();
  ok(sb(d,'step','S9','working'));
  ok(submitBacklog(d));
  const target='A5', part={output:'backlog',id:'PLT-002'};
  const {revision}=plan(d);
  for(const kind of ['approve','requestChanges']) {
    replyFrom(d,{kind,target,part,text:'Issue only'});
    assert.match(ok(sb(d,'replies')).out,/could not be read/);
    assert.equal(plan(d).revision,revision);
    assert.equal(plan(d).waitingFor.approvalRevision,revision);
    assert.equal(plan(d).steps[8].status,'waitingForSimon');
    assert.equal(plan(d).history.some(h=>h.kind==='approved'&&h.target==='A5'),false);
  }
  replyFrom(d,{kind:'comment',target,part,text:'Approved issue PLT-002.'});
  ok(sb(d,'replies'));
  assert.equal(plan(d).history.at(-1).kind,'commented');
  assert.equal(plan(d).steps[8].status,'waitingForSimon');
  replyFrom(d,{kind:'approve',target,part:null,revision});
  ok(sb(d,'replies'));
  assert.equal(plan(d).steps[8].status,'done');
  assert.equal(plan(d).history.filter(h=>h.kind==='approved'&&h.target==='A5').length,1);
});

test('BKL1 drafts must be private direct children and cannot have another link',()=>{
  const d=readyForBacklog();
  ok(sb(d,'step','S9','working'));
  const submit=file=>sb(d,'backlog','--file',file);
  const local=path.join(d,'private.json');
  const outside=path.join(path.dirname(d),'outside.json');
  const nested=path.join(d,'nested','draft.json');
  mkdirSync(path.dirname(nested));
  for (const file of [local,outside,nested]) writeFileSync(file,JSON.stringify(briefs()),{mode:0o600});
  for (const file of [outside,nested]) refused(submit(file),/plan folder/);
  const link=path.join(d,'link.json');
  symlinkSync(outside,link);
  refused(submit(link),/link/);
  linkSync(local,local+'.copy');
  refused(submit(local),/private/);
  rmSync(local+'.copy');
  for(const mode of [0o644,0o660,0o700]){
    chmodSync(local,mode);
    refused(submit(local),/private/);
  }
  chmodSync(local,0o600);
  ok(submit(local));
});

test('BKL2 BKL3 reject structure and links in plain text and invalid label types',()=>{
  const d=readyForBacklog();
  ok(sb(d,'step','S9','working'));
  for(const field of ['title','outcome','context','readFirst','tasks','acceptance','validation']) {
    for(const text of ['## New section','[click](https://example.test)','See https://example.test','<img src=x>','~~~js','    hidden','bad\u2028line','bad\u0000data']) {
      const items=briefs();
      items[1][field]=Array.isArray(items[1][field])?[text]:text;
      refused(submitBacklog(d,items),/invalid backlog/i);
    }
  }
  for(const labels of [[['type:web']],['type:web','type:web']]) {
    const items=briefs();items[1].labels=labels;
    refused(submitBacklog(d,items),/invalid backlog/i);
  }
  assert.equal(plan(d).waitingFor,null);
});

function setupAnswer(d,text) {
  const target=plan(d).questions.at(-1).id;
  replyFrom(d,{kind:'answer',target,text});
  ok(sb(d,'replies'));
}

function startConfirmed(d) {
  ok(startFixture(d));
  if(plan(d).repository.isNew){
    ok(sb(d,'setup-confirm'));
    setupAnswer(d,'Private org/plant');
  }
}

function publicSetup() {
  const f=setupFixture();
  Object.assign(f.remote,{private:false,visibility:'public'});
  const p=plan(f.d);
  p.questions.find(q=>q.id==='Q-20').answer='Private';
  writeFileSync(path.join(f.d,'plan.json'),JSON.stringify(p));
  ok(startFixture(f.d));
  return f;
}

test('SRP1 SRP4 SRP5 resume a public S8 with an older private answer and keep A4 protected',()=>{
  const {d,call,publishSetup,check,merge,remote,rules,runs}=publicSetup();
  const before=plan(d);
  refused(publishSetup(),/confirm/i);
  ok(call('setup-confirm'));
  const q=plan(d).questions.at(-1);
  assert.equal(q.step,'S8');
  assert.equal(q.options[0],'Public org/plant');
  assert.match(q.text,/public/i);
  refused(sb(d,'answer',q.id,'--text',q.options[0]),/Plan tab/);
  refused(call('setup-confirm'),/waiting|working/i);
  setupAnswer(d,'Public org/other');
  refused(publishSetup(),/confirm/i);
  ok(call('setup-confirm'));
  setupAnswer(d,q.options[0]);
  assert.deepEqual(plan(d).workflow,before.workflow);
  assert.deepEqual(plan(d).history.slice(0,before.history.length),before.history);
  assert.equal(plan(d).questions.find(q=>q.id==='Q-20').answer,'Private');
  const removed=rules.shift();
  refused(publishSetup(),/Protect main/);
  rules.unshift(removed);
  const review=runs.pop();
  refused(publishSetup(),/Codex Review/);
  runs.push(review);
  ok(publishSetup());
  merge();
  Object.assign(remote,{private:true,visibility:'private'});
  refused(check(),/visibility/i);
  Object.assign(remote,{private:false,visibility:'public'});
  ok(check());
  assert.equal(plan(d).steps[7].status,'done');
});

for(const key of ['OPENAI_API_KEY','REPO_ADMIN_TOKEN']) test('SRP2 SRP3 recheck missing '+key+' before first push',()=>{
  const {d,call,remote,secrets,branches,owner}=publicSetup();
  const ready=()=>call('setup-ready');
  refused(ready(),/confirm/i);
  ok(call('setup-confirm'));
  setupAnswer(d,'Public org/plant');
  function paused(pattern) {
    ok(ready());
    assert.equal(plan(d).waitingFor.step,'S8');
    assert.match(plan(d).questions.at(-1).text,pattern);
    setupAnswer(d,'Check again');
  }
  owner.id++;
  paused(/account/i);
  owner.id--;
  remote.permissions.admin=false;
  paused(/permission/i);
  remote.permissions.admin=true;
  remote.visibility='internal';
  paused(/visibility/i);
  remote.visibility='public';
  secrets.delete(key);
  ok(ready());
  assert.equal(plan(d).waitingFor.step,'S8');
  assert.match(plan(d).questions.at(-1).text,new RegExp(key));
  assert.doesNotMatch(planText(d),/internal GitHub diagnostic/);
  refused(ready(),/waiting|working/i);
  setupAnswer(d,'Check again');
  ok(ready());
  assert.equal(plan(d).waitingFor.step,'S8');
  secrets.add(key);
  setupAnswer(d,'Check again');
  assert.match(ok(ready()).out,/ready for the first push/i);
  assert.equal(plan(d).waitingFor,null);
  branches.push({name:'main'});
  paused(/empty|repeat/i);
  assert.equal(plan(d).steps[7].status,'working');
});

test('SRP2 existing repositories never enter bootstrap or secret setup',()=>{
  const {d,call,calls}=setupFixture(true);
  ok(startFixture(d));
  for (const command of ['setup-confirm','setup-ready']) refused(call(command),/new repository/i);
  assert.deepEqual(calls,[]);
});

test('SRP1 SRP2 SRP3 instructions collect the destination and check readiness before the root push',()=>{
  const intake=readFileSync(path.join(root,'plan-intake/SKILL.md'),'utf8');
  const setup=readFileSync(path.join(root,'plan-repo-setup/SKILL.md'),'utf8');
  const global=readFileSync(path.join(root,'global-instructions/AGENTS.md'),'utf8');
  assert.match(intake,/Q-08.*owner\/name/);
  assert.match(intake,/Q-20.*public/i);
  assert.match(global,/brand-new empty.*public.*private/i);
  assert.match(setup,/setup-confirm[^]*--public[^]*setup-ready[^]*git push/);
  for (const key of ['OPENAI_API_KEY','REPO_ADMIN_TOKEN']) assert.ok(setup.includes(key));
});

test('SRP2 before creation check organisation rights and protection eligibility',()=>{
  const {d,call,org,membership,calls}=publicSetup();
  const pre=()=>call('setup-ready','--before-create');
  ok(call('setup-confirm'));
  setupAnswer(d,'Private org/plant');
  for(const name of ['free',undefined]){
    org.plan.name=name;
    ok(pre());
    assert.match(plan(d).questions.at(-1).text,/protection/i);
    assert.equal(plan(d).waitingFor.step,'S8');
    setupAnswer(d,'Check again');
  }
  org.plan.name='team';
  assert.match(ok(pre()).out,/ready to create.*private/i);
  ok(call('setup-confirm'));
  setupAnswer(d,'Public org/plant');
  org.plan.name='free';
  membership.state='pending';
  ok(pre());
  assert.match(plan(d).questions.at(-1).text,/permission/i);
  setupAnswer(d,'Check again');
  membership.state='active';
  assert.match(ok(pre()).out,/ready to create.*public/i);
  assert.ok(calls.every(r=>!r.includes('secrets')));
});

test('SRP4 resume before testing an empty destination and reuse a pushed setup PR',()=>{
  const skill=readFileSync(path.join(root,'plan-repo-setup/SKILL.md'),'utf8');
  assert.match(skill,/S8 is already working[^]*skip step 2[^]*absent or empty/);
  assert.match(skill,/reuse the open setup PR/i);
});

test('SRP4 private-only legacy A4 receipts still verify the original visibility',()=>{
  const {d,publishSetup,check,merge,remote}=setupFixture();
  startConfirmed(d);
  ok(publishSetup());
  const p=plan(d);
  p.questions=p.questions.filter(q=>q.step!=='S8');
  writeFileSync(path.join(d,'plan.json'),JSON.stringify(p));
  merge();
  Object.assign(remote,{private:false,visibility:'public'});
  refused(check(),/visibility/i);
  Object.assign(remote,{private:true,visibility:'private'});
  ok(check());
});

test('SRP2 no ready signal for a taken or unverifiable destination',()=>{
  const {d,call,probe,remote,calls}=publicSetup();
  ok(call('setup-confirm'));
  setupAnswer(d,'Public org/plant');
  for(const result of ['taken',remote,null,undefined,{},new Error('private diagnostic')]){
    probe.result=result;
    const response=ok(call('setup-ready','--before-create'));
    assert.doesNotMatch(response.out,/ready to create|private diagnostic/i);
    assert.equal(calls.at(-1),'repos/org/plant');
    assert.equal(plan(d).waitingFor.step,'S8');
    assert.match(plan(d).questions.at(-1).text,/org\/plant/);
    setupAnswer(d,'Check again');
  }
  probe.result='absent';
  assert.match(ok(call('setup-ready','--before-create')).out,/Ready to create public org\/plant/);
});

test('SRP2 GitHub availability probe only accepts an authenticated, scoped 404',async()=>{
  const {probeRepository}=await import('../../plan/scripts/decisions.mjs');
  assert.equal(probeRepository('repos/org/plant',()=>Buffer.from('{}')),'taken');
  const probe=(http,headers)=>probeRepository('repos/org/plant',(_cmd,args)=>{
    assert.ok(args.includes('--include'));
    throw Object.assign(new Error('gh failed'),{status:1,stdout:Buffer.from('HTTP/2 '+http+'\r\n'+headers+'\r\n\r\n{}')});
  });
  assert.equal(probe(404,'X-Oauth-Scopes: read:org, repo'),'absent');
  for(const [code,header] of [[403,'X-Oauth-Scopes: repo'],[404,'X-Oauth-Scopes: public_repo'],[404,''],[404,'X-Oauth-Scopes: repo\r\nX-GitHub-SSO: required']]){
    assert.throws(()=>probe(code,header));
  }
});

test('SRP6 only a specific Plan tab choice can waive two missing controls on game-1 PR #2',()=>{
  const {d,call,publishSetup,remote,pr,rules,runs,merge,check}=setupFixture(false,true);
  Object.assign(remote,{id:1512318656,private:false,visibility:'public'});
  rules.length=0;
  const review=runs.pop();
  ok(startFixture(d));
  ok(call('setup-confirm'));
  const q=plan(d).questions.at(-1);
  assert.match(q.options[2],/unprotected main and no Codex Review/);
  refused(sb(d,'answer',q.id,'--text',q.options[2]),/Plan tab/);
  setupAnswer(d,q.options[0]);
  refused(publishSetup(),/Protect main/);
  ok(call('setup-confirm'));
  setupAnswer(d,q.options[2]);
  refused(call('setup-ready'),/confirm/i);
  for(const [object,key,value] of [[remote,'id',1],[pr.head,'sha','b'.repeat(40)]]){
    const original=object[key];
    object[key]=value;
    refused(publishSetup(),/exception/i);
    object[key]=original;
  }
  refused(publishSetup(pr.html_url.replace('/2','/3')),/exception/i);
  runs.push({...review,conclusion:'failure'});
  refused(publishSetup(),/Codex Review/);
  runs.pop();
  for(const run of runs){
    run.conclusion='failure';
    refused(publishSetup(),new RegExp(run.name.split(' ')[0]));
    run.conclusion='success';
  }
  ok(publishSetup());
  const p=plan(d);
  const receipt=JSON.parse(readFileSync(path.join(d,p.outputs.at(-1).file)));
  assert.deepEqual(receipt.exception,{project:remote.full_name,decision:q.options[2],by:'simon',
    at:p.questions.at(-1).answeredAt,waived:['main protection','Codex Review'],passed:runs.map(r=>r.name)});
  merge();
  pr.merged_by.id=1;
  refused(check(),/Simon/);
  pr.merged_by.id=31061938;
  runs[0].conclusion='failure';
  refused(check(),/Branch Name/);
  runs[0].conclusion='success';
  ok(check());
  ok(sb(d,'step','S9','working'));
});

test('SRP6 rejects a plan that began with a pre-existing repository even with the same name',()=>{
  const {d,call}=setupFixture(true,true);
  ok(startFixture(d));
  refused(call('setup-confirm'),/Only for a new repository/);
});

function approvedBacklog() {
  const d=readyForBacklog();
  ok(sb(d,'step','S9','working'));
  ok(submitBacklog(d));
  replyFrom(d,{kind:'approve',target:'A5'});
  ok(sb(d,'replies'));
  return d;
}

test('PUB1 S10 requires the approved snapshot and cannot be skipped or completed by hand',()=>{
  const d=approvedBacklog();
  const file=path.join(d,'plan.json'), p=plan(d);
  const backlogFile=path.join(d,p.outputs.at(-1).file);
  const bytes=readFileSync(backlogFile);
  writeFileSync(backlogFile,bytes+' ');
  refused(sb(d,'step','S10','working'),/recorded backlog/);
  writeFileSync(backlogFile,bytes);
  writeFileSync(file,JSON.stringify({...p,history:p.history.filter(h=>h.target!=='A5')}));
  refused(sb(d,'step','S10','working'),/A5/);
  writeFileSync(file,JSON.stringify(p));
  refused(sb(d,'step','S10','notApplicable','--reason','skip','--by','simon'),/S10/);
  ok(sb(d,'step','S10','working'));
  refused(sb(d,'step','S10','done','--note','published'),/board/i);
  refused(sb(d,'step','S11','working'),/S10/);
});

function boardFixture() {
  const d=approvedBacklog();
  ok(sb(d,'step','S10','working'));
  const project='https://github.com/orgs/org/projects/7', base='https://github.com/org/plant/issues/';
  const markdown=readFileSync(path.join(d,plan(d).outputs.at(-1).file),'utf8');
  const sections=markdown.split(/^## /m).slice(1);
  const connection=nodes=>({nodes,pageInfo:{hasNextPage:false}});
  const issues=briefs().map((b,i)=>({
    number:i+11,url:base+(i+11),title:b.id+' '+b.title,state:'OPEN',
    body:sections[i].split('\n').slice(1).join('\n').trim().replace('Parent issue: PLT-001','Parent issue: [PLT-001 #11]('+base+'11)').replace('Blocked by PLT-002','Blocked by PLT-002 #12'),
    parent:i?{url:base+'11'}:null,
    labels:connection([...b.labels,b.priority,'phase:g1'].map(name=>({name}))),
    projectItems:connection([{project:{url:project,closed:false},isArchived:false,
      status:{name:i===1?'Ready':'Backlog'},priority:{name:'P1'}}]),
    prs:connection([])
  }));
  const projectInfo={url:project,closed:false,viewerCanUpdate:true,
    status:{options:['Backlog','Ready','In Progress','Done'].map(name=>({name}))},
    priority:{options:['P0','P1','P2'].map(name=>({name}))}};
  function verify(rows=issues,number='7',page=connection(rows),preview=false) {
    const github=(route,options)=>{
      if(route==='user') return {id:31061938,login:'simonholmes001'};
      assert.equal(route,'graphql');
      assert.match(options.query,/^query /);
      assert.doesNotMatch(options.query,/mutation/);
      return {data:{organization:{projectV2:projectInfo},repository:{nameWithOwner:'org/plant',hasIssuesEnabled:true,viewerPermission:'ADMIN',issues:options.variables.after?connection(rows.slice(1)):page}}};
    };
    return run(['board',...(preview?['--preview']:[]),'--project',number,'--plan',d],{now,stateDir:path.dirname(path.dirname(d)),github});
  }
  return {d,issues,verify,project,projectInfo,preview:rows=>verify(rows,'7',undefined,true)};
}

test('PUB4 incomplete and conflicting GitHub evidence never closes S10',()=>{
  const {d,issues,verify}=boardFixture();
  const p=plan(d);
  for(const change of [
    rows=>rows.pop(), rows=>rows.push(rows[1]), rows=>rows[1].title+=' changed',
    rows=>rows[1].parent=null, rows=>rows[2].body=rows[2].body.replace('#12','#99'),
    rows=>rows[2].body=rows[2].body.replace('- [ ]','-'), rows=>rows[0].labels.nodes.shift(),
    rows=>rows[1].projectItems.nodes[0].priority.name='P0',rows=>rows[1].projectItems.nodes[0].status.name='Backlog',
    rows=>rows[2].projectItems.nodes[0].isArchived=true,rows=>rows[0].projectItems.nodes.push(rows[0].projectItems.nodes[0]),
    rows=>rows[1].labels.pageInfo.hasNextPage=true,rows=>rows[0].projectItems.nodes[0].project.closed=true
  ]){
    const rows=structuredClone(issues);
    change(rows);
    refused(verify(rows),/board|PLT-/i);
  }
  refused(verify(issues,'8'),/board|project/i);
  refused(verify(issues,'-1'),/project/i);
  assert.deepEqual(plan(d),p);
  assert.equal(existsSync(path.join(d,'board.json')),false);
  writeFileSync(path.join(d,p.outputs.at(-1).file),'changed');
  refused(verify(),/recorded backlog/);
});

test('PUB4 resume, verify every page, record one private board copy and stop before S11',()=>{
  const {d,issues,verify,project}=boardFixture();
  refused(verify(issues.slice(0,2)),/PLT-003/);
  const file=path.join(d,'board.json');
  symlinkSync('plan.json',file);
  refused(verify(),/link/);
  rmSync(file);
  issues[2].prs.nodes.push({number:22,url:'https://github.com/org/plant/pull/22',state:'OPEN',headRefName:'feat/name'});
  ok(verify(issues,'7',{nodes:issues.slice(0,1),pageInfo:{hasNextPage:true,endCursor:'next'}}));
  const p=plan(d),board=JSON.parse(readFileSync(file));
  assert.equal(statSync(file).mode&0o777,0o600);
  assert.deepEqual(validate(read('plan/contracts/board-copy.schema.json'),board),[]);
  assert.deepEqual(boardProblems(board,p),[]);
  assert.equal(board.project.url,project);
  assert.equal(board.planId,p.id);
  assert.deepEqual(board.issues.map(i=>[i.number,i.parent,i.blockedBy,i.status]),[[11,null,[],'Backlog'],[12,11,[],'Ready'],[13,11,[12],'Backlog']]);
  assert.equal(board.issues[2].pullRequests[0].branch,'feat/name');
  assert.equal(p.history.at(-1).text,project);
  assert.deepEqual(p.steps.slice(9).map(s=>s.status),['done','notStarted','notStarted']);
  refused(verify(),/S10/);
  assert.deepEqual(sound(d),[]);
});

test('PUB2 PUB3 the planner resumes its actual publication actions after a partial write',()=>{
  const {d,issues,preview,verify,projectInfo}=boardFixture();
  const live=[], trace=[];
  const actions=()=>JSON.parse(ok(preview(live)).out);
  for (const key of ['viewerCanUpdate','url','priority']) {
    const saved=projectInfo[key]; projectInfo[key]=null;
    refused(preview(live),/project/i);
    projectInfo[key]=saved;
  }
  function apply(action) {
    const i=issues.findIndex(row=>row.title.startsWith(action.id+' '));
    const expected=issues[i];
    trace.push(action.kind+' '+action.id);
    if(action.kind==='create'){
      assert.equal(action.title,expected.title);
      live.push({...structuredClone(expected),body:action.body,parent:null,projectItems:{nodes:[],pageInfo:{hasNextPage:false}}});
    } else {
      assert.equal(action.number,expected.number);
      if(action.kind==='brief') live[i].body=action.body;
      else if(action.kind==='parent') live[i].parent={url:live.find(x=>x.number===action.parent).url};
      else if(action.kind==='add') live[i].projectItems.nodes.push({isArchived:false,project:projectInfo,status:null,priority:null});
      else if(action.kind==='fields') Object.assign(live[i].projectItems.nodes[0],{status:{name:action.status},priority:{name:action.priority}});
      else assert.fail(action.kind);
    }
  }
  apply(actions()[0]); // interrupted after one creation
  for(let round=0;round<10;round++){
    const pending=actions();
    if(!pending.length) break;
    pending.forEach(apply);
  }
  for(const kind of ['create','add']) assert.equal(trace.filter(t=>t.startsWith(kind+' ')).length,3);
  assert.deepEqual(actions(),[]);
  live[1].state='CLOSED';
  live[1].body='Human edits';
  refused(preview(live),/closed/i);
  live[1].body=issues[1].body;
  refused(preview(live),/closed/i);
  live[1].projectItems.nodes[0].status.name='Done';
  assert.deepEqual(actions(),[]);
  refused(preview([...live,live[0]]),/duplicate/i);
  assert.equal(plan(d).steps[9].status,'working');
  ok(verify(live));
});

test('PUB3 no update instructions for unrelated content or work in progress',()=>{
  const {issues,preview}=boardFixture();
  const blocked=issues[2];
  blocked.body='Work by another author';
  refused(preview(issues),/PLT-003/);
  blocked.body='Pending approved brief for PLT-003';
  blocked.projectItems.nodes[0].status.name='In Progress';
  refused(preview(issues),/PLT-003/);
  issues.pop();
  issues[1].body='Changed text';
  refused(preview(issues),/PLT-002/);
});

test('PUB3 conflicts in Factory routing labels never yield a ready board',()=>{
  const {issues,preview}=boardFixture();
  for(const name of ['epic','P2','type:decision','phase:g2']){
    const rows=structuredClone(issues);
    rows[1].labels.nodes.push({name});
    refused(preview(rows),/PLT-002/);
  }
  issues[2].body='Pending approved brief for PLT-003';
  issues[2].prs.nodes.push({number:99,state:'OPEN'});
  refused(preview(issues),/PLT-003/);
});

test('PUB1 reject incompatible board drafts before A5',()=>{
  const d=readyForBacklog();
  ok(sb(d,'step','S9','working'));
  for(const rows of [
    JSON.parse(JSON.stringify(briefs()).replaceAll('PLT-','A-')),
    JSON.parse(JSON.stringify(briefs()).replaceAll('PLT-00','PLT-10000')),
    briefs().map(row=>({...row,gate:'g100'})),
    briefs().map(row=>({...row,outcome:'a'.repeat(65536)}))
  ]) {
    refused(submitBacklog(d,rows),/board/i);
    assert.equal(plan(d).waitingFor,null);
  }
});

test('PUB1 an incompatible legacy approval can only be replaced through a new A5 before publication',()=>{
  const d=approvedBacklog();
  const p=plan(d), file=path.join(d,p.outputs.at(-1).file);
  const replacement=path.join(d,'corrected.json');
  const corrected=briefs();
  corrected[1].title='Add a named plant';
  writeFileSync(replacement,JSON.stringify(corrected),{mode:0o600});
  const replace=()=>sb(d,'backlog','--replace-incompatible','--file',replacement);
  refused(replace(),/compatible/i);
  const legacy=readFileSync(file,'utf8').replaceAll('Gate: g1','Gate: g100').replaceAll('phase:g1','phase:g100');
  p.history.findLast(h=>h.kind==='outputRecorded').text='backlog sha256 '+createHash('sha256').update(legacy).digest('hex');
  writeFileSync(file,legacy);
  writeFileSync(path.join(d,'plan.json'),JSON.stringify(p));
  refused(sb(d,'step','S10','working'),/board/i);
  refused(sb(d,'backlog','--file',replacement),/S9/);
  ok(replace());
  assert.equal(plan(d).waitingFor.approval,'A5');
  refused(sb(d,'step','S10','working'),/A5/);
  replyFrom(d,{kind:'approve',target:'A5'});
  ok(sb(d,'replies'));
  ok(sb(d,'step','S10','working'));
  refused(replace(),/S10|compatible/);
  assert.equal(readFileSync(file,'utf8'),legacy);
});
