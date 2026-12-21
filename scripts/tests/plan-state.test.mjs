// The plan state writer (plan/scripts/plan-state.mjs): every file it writes passes Switchboard's
// schema and plan rules (plan/contracts/), and answers typed in the terminal and replies from the Plan
// tab give the same result (Switchboard PRD SKL-12, SKL-13; ADR 0002).
import { test, after } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, symlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { run, forTests } from '../../plan/scripts/plan-state.mjs';
import { validate } from '../../plan/contracts/json-schema-lite.mjs';
import { planProblems, replyFileName, replyProblems } from '../../plan/contracts/plan-contracts.mjs';

const root = path.resolve(import.meta.dirname, '../..');
const read = (file) => JSON.parse(readFileSync(path.join(root, file), 'utf8'));
const schema = read('plan/contracts/plan-state.schema.json');
const workflow = read('plan/workflow.json');
mkdirSync(path.join(root, '.artifacts'), { recursive: true });
const scratch = mkdtempSync(path.join(root, '.artifacts', 'plan-state-'));
after(() => rmSync(scratch, { recursive: true, force: true }));

let clock = Date.parse('2026-12-14T10:00:00Z');
const now = () => new Date((clock += 60_000));
let count = 0;
const newState = () => path.join(scratch, `state-${++count}`, 'plans');
const sb = (planDir, ...args) => run([...args, '--plan', planDir], { now, stateDir: path.dirname(path.dirname(planDir)) });
const plan = (planDir) => JSON.parse(readFileSync(path.join(planDir, 'plan.json'), 'utf8'));
const sound = (planDir) => {
  const p = plan(planDir);
  return [...validate(schema, p), ...planProblems(p, workflow, readdirSync(planDir))];
};
const ok = (result) => { assert.equal(result.code, 0, result.out); return result; };
const refused = (result, text) => { assert.notEqual(result.code, 0); assert.match(result.out, text); };

function started(id = 'plant-care') {
  const planDir = path.join(newState(), id);
  ok(sb(planDir, 'start', '--idea', 'Remind me to water my plants', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', 'sb-plan-1'));
  return planDir;
}

function inS3(id) {
  const planDir = started(id);
  ok(sb(planDir, 'step', 'S1', 'done', '--note', 'Understood.'));
  ok(sb(planDir, 'step', 'S2', 'notApplicable', '--reason', 'new repository', '--by', 'planner'));
  ok(sb(planDir, 'step', 'S3', 'working'));
  return planDir;
}

const replyFrom = (planDir, fields) => {
  const p = plan(planDir);
  const reply = { schemaVersion: 1, planId: p.id, revision: p.revision, at: now().toISOString(), source: 'tab', text: null, part: null, ...fields };
  mkdirSync(path.join(planDir, 'replies'), { recursive: true });
  writeFileSync(path.join(planDir, 'replies', replyFileName(reply, '0a1b2c3d')), JSON.stringify(reply));
  return reply;
};

test('the contract files are unchanged copies of the Switchboard commit named in SOURCE.json', () => {
  const source = read('plan/contracts/SOURCE.json');
  assert.equal(source.repository, 'tinyrobotcompany/Switchboard');
  assert.match(source.commit, /^[0-9a-f]{40}$/);
  const files = readdirSync(path.join(root, 'plan/contracts')).filter((f) => f !== 'SOURCE.json').sort();
  assert.deepEqual(Object.keys(source.files).sort(), files);
  for (const [file, { sha256 }] of Object.entries(source.files)) {
    assert.equal(createHash('sha256').update(readFileSync(path.join(root, 'plan/contracts', file))).digest('hex'), sha256, file);
  }
});

test('start writes a sound plan in S1, private to its owner, and keeps one copy of the workflow version', () => {
  const planDir = started();
  assert.deepEqual(sound(planDir), []);
  const p = plan(planDir);
  assert.equal(p.revision, 1);
  assert.deepEqual(p.workflow, { name: workflow.name, version: workflow.version });
  assert.deepEqual(p.steps.map((s) => s.status).slice(0, 2), ['working', 'notStarted']);
  assert.equal(statSync(planDir).mode & 0o777, 0o700);
  assert.equal(statSync(path.join(planDir, 'plan.json')).mode & 0o777, 0o600);
  const copy = path.join(path.dirname(planDir), '_workflows', `${workflow.name}-${workflow.version}.json`);
  assert.equal(readFileSync(copy, 'utf8'), readFileSync(path.join(root, 'plan/workflow.json'), 'utf8'));
  const second = path.join(path.dirname(planDir), 'second');
  ok(sb(second, 'start', '--idea', 'Another', '--repo-path', '/Users/example/demo', '--repo-name', 'example/demo', '--existing', '--agent', 'claudeCode', '--terminal', '-'));
  assert.deepEqual(readdirSync(path.join(path.dirname(planDir), '_workflows')), [`${workflow.name}-${workflow.version}.json`]);
  refused(sb(planDir, 'start', '--idea', 'Again', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-'), /already has a plan/);
});

// Switchboard starts a plan by writing <plan>/start.json, private to Simon, and a fixed first message that names
// only the plan folder, so the idea never reaches a command line (Switchboard #170, Option A).
const hostileIdea = 'Water $(rm -rf ~) `id` "quoted" \'single\' #{session_name} ; && | > /tmp/x \\ \u00e9t\u00e9 \ud83c\udf31';
function startFile(planDir, fields = {}, mode = 0o600) {
  mkdirSync(planDir, { recursive: true, mode: 0o700 });
  const file = path.join(planDir, 'start.json');
  const body = { schemaVersion: 1, idea: hostileIdea, repository: { path: '/Users/example/Projects/plant-care', name: 'example/plant-care', isNew: true }, agent: 'claudeCode', terminal: 'swb-plan-plant-care', ...fields };
  writeFileSync(file, JSON.stringify(body));
  chmodSync(file, mode);
  return file;
}

test('start --from takes the idea, repository, agent and terminal from the start file, unchanged', () => {
  const planDir = path.join(newState(), 'plant-care');
  ok(sb(planDir, 'start', '--from', startFile(planDir)));
  const p = plan(planDir);
  assert.equal(p.idea, hostileIdea);
  assert.deepEqual(p.repository, { path: '/Users/example/Projects/plant-care', name: 'example/plant-care', isNew: true });
  assert.deepEqual(p.planner, { agent: 'claudeCode', terminal: 'swb-plan-plant-care' });
  assert.deepEqual(sound(planDir), []);
});

test('start --from refuses a start file it cannot trust, and starts nothing', () => {
  const cases = [
    ['others can read it', (dir) => startFile(dir, {}, 0o644), /readable by others/],
    ['it is missing', (dir) => { mkdirSync(dir, { recursive: true }); return path.join(dir, 'start.json'); }, /no start file/],
    ['it is a link', (dir) => { const real = startFile(path.join(dir, '..', 'elsewhere')); mkdirSync(dir, { recursive: true }); symlinkSync(real, path.join(dir, 'start.json')); return path.join(dir, 'start.json'); }, /not a plain file/],
    ['it is not JSON', (dir) => { const f = startFile(dir); writeFileSync(f, '{ not json'); return f; }, /not valid JSON/],
    ['a field is unknown', (dir) => startFile(dir, { extra: 1 }), /unknown field extra/],
    ['a field is missing', (dir) => { const f = startFile(dir); const b = JSON.parse(readFileSync(f, 'utf8')); delete b.agent; writeFileSync(f, JSON.stringify(b)); return f; }, /needs agent/],
    ['the version is not 1', (dir) => startFile(dir, { schemaVersion: 2 }), /schemaVersion 1/],
    ['the idea is not text', (dir) => startFile(dir, { idea: 42 }), /idea must be text/],
    ['it is in another plan folder', (dir) => startFile(path.join(dir, '..', 'another')), /this plan's own start\.json/],
  ];
  for (const [name, make, text] of cases) {
    const planDir = path.join(newState(), 'plant-care');
    refused(sb(planDir, 'start', '--from', make(planDir)), text);
    assert.equal(existsSync(path.join(planDir, 'plan.json')), false, name);
  }
  const planDir = path.join(newState(), 'plant-care');
  refused(sb(planDir, 'start', '--from', startFile(planDir), '--idea', 'Another'), /--from or the flags, not both/);
});

test('start refuses a workflow copy of the same version that differs from this one', () => {
  const plans = newState();
  mkdirSync(path.join(plans, '_workflows'), { recursive: true });
  writeFileSync(path.join(plans, '_workflows', `${workflow.name}-${workflow.version}.json`), '{"changed":true}');
  refused(sb(path.join(plans, 'p'), 'start', '--idea', 'x', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-'), /differs/);
  assert.equal(existsSync(path.join(plans, 'p', 'plan.json')), false);
});

test('every step from S1 to S4 leaves a sound plan file, and a refused change leaves it as it was', () => {
  const planDir = inS3();
  assert.deepEqual(sound(planDir), []);
  ok(sb(planDir, 'ask', 'Q-01', '--proposed', 'Forgetting to water plants', '--option', 'Forgetting to water plants'));
  ok(sb(planDir, 'ask', 'Q-02'));
  refused(sb(planDir, 'step', 'S3', 'done'), /S3 is done but base question Q-03 is missing/);
  for (const q of workflow.questions.slice(2)) ok(sb(planDir, 'ask', q.id));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  assert.deepEqual(sound(planDir), []);
  assert.equal(plan(planDir).questions[0].text, workflow.questions[0].text);
  const before = readFileSync(path.join(planDir, 'plan.json'), 'utf8');
  refused(sb(planDir, 'step', 'S3', 'done'), /S3 waits for Simon's answers: only his reply ends the wait/);
  refused(sb(planDir, 'step', 'S3', 'working'), /S3 waits for Simon's answers/);
  refused(sb(planDir, 'step', 'S5', 'working'), /S4 is not finished/);
  refused(sb(planDir, 'ask', 'F-01', '--text', 'Which plants?'), /follow-up questions come after every base question is answered/);
  refused(sb(planDir, 'ask', 'Q-99'), /Q-99 is not a base question/);
  refused(sb(planDir, 'step', 'S6', 'notApplicable'), /needs --reason and --by/);
  refused(sb(planDir, 'ask', 'Q-01'), /S3 waits for Simon's answers: nothing in it changes until his reply/);
  refused(sb(planDir, 'wait', 'followUpsDone'), /S3 waits for Simon's answers: nothing in it changes until his reply/);
  assert.equal(readFileSync(path.join(planDir, 'plan.json'), 'utf8'), before);

  for (const q of workflow.questions) ok(sb(planDir, 'answer', q.id, '--text', 'Yes'));
  assert.equal(plan(planDir).waitingFor, null, 'the wait ends with the last open question');
  ok(sb(planDir, 'step', 'S3', 'done'));
  ok(sb(planDir, 'step', 'S4', 'working'));
  ok(sb(planDir, 'ask', 'F-01', '--text', 'Which plants?', '--not-blocking'));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S4'));
  ok(sb(planDir, 'answer', 'F-01', '--status', 'later'));
  assert.equal(plan(planDir).waitingFor, null, 'a question left for later is a reply too: the wait ends');
  ok(sb(planDir, 'wait', 'followUpsDone'));
  refused(sb(planDir, 'step', 'S4', 'done'), /S4 waits for Simon's followUpsDone: only his reply ends the wait/);
  assert.deepEqual(sound(planDir), []);
  replyFrom(planDir, { kind: 'followUpsDone', target: 'S4' });
  ok(sb(planDir, 'replies'));
  ok(sb(planDir, 'step', 'S4', 'done'));
  assert.deepEqual(sound(planDir), []);
  const p = plan(planDir);
  assert.deepEqual(p.steps.slice(0, 4).map((s) => s.status), ['done', 'notApplicable', 'done', 'done']);
  assert.deepEqual(p.history.map((h) => h.kind).filter((k) => k !== 'answered'), ['stepDone', 'stepDone', 'later', 'followUpsDone', 'stepDone']);
});

test('an answer typed in the terminal and the same answer from the Plan tab give the same result', () => {
  const viaTerminal = inS3('via-terminal');
  const viaTab = inS3('via-tab');
  for (const planDir of [viaTerminal, viaTab]) { ok(sb(planDir, 'ask', 'Q-01')); ok(sb(planDir, 'ask', 'Q-02')); ok(sb(planDir, 'wait', 'answers', '--step', 'S3')); }
  ok(sb(viaTerminal, 'answer', 'Q-01', '--text', 'Forgetting to water plants'));
  ok(sb(viaTerminal, 'answer', 'Q-02', '--status', 'notApplicable', '--text', 'Only Simon'));
  replyFrom(viaTab, { kind: 'answer', target: 'Q-01', text: 'Forgetting to water plants' });
  replyFrom(viaTab, { kind: 'notApplicable', target: 'Q-02', text: 'Only Simon' });
  const result = ok(sb(viaTab, 'replies'));
  assert.match(result.out, /Q-01: answered/);
  const shape = (planDir) => {
    const p = plan(planDir);
    return {
      questions: p.questions.map(({ id, status, answer }) => ({ id, status, answer })),
      history: p.history.filter((h) => h.by === 'simon').map(({ kind, target, text }) => ({ kind, target, text })),
      waitingFor: p.waitingFor,
    };
  };
  assert.deepEqual(shape(viaTab), shape(viaTerminal));
  assert.deepEqual(plan(viaTab).questions.map((q) => q.source), ['tab', 'tab']);
  assert.deepEqual(plan(viaTerminal).questions.map((q) => q.source), ['terminal', 'terminal']);
  assert.deepEqual(readdirSync(path.join(viaTab, 'replies')), ['done']);
  assert.equal(readdirSync(path.join(viaTab, 'replies', 'done')).length, 2);
});

test('a reply the plan has moved past, or one that cannot be read, is set aside and the plan stays sound', () => {
  const planDir = inS3();
  ok(sb(planDir, 'ask', 'Q-01'));
  ok(sb(planDir, 'ask', 'Q-02'));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  const stale = replyFrom(planDir, { kind: 'answer', target: 'Q-02', text: 'Simon', revision: plan(planDir).revision - 1 });
  ok(sb(planDir, 'answer', 'Q-01', '--text', 'Typed in the terminal'));
  writeFileSync(path.join(planDir, 'replies', 'broken.json'), '{ not json');
  const result = ok(sb(planDir, 'replies'));
  assert.match(result.out, /Q-02: refused, the plan has moved on/);
  assert.match(result.out, /broken.json: could not be read/);
  const p = plan(planDir);
  assert.equal(p.questions[1].status, 'open');
  assert.deepEqual(p.history.at(-1), { at: stale.at, kind: 'refused', target: 'Q-02', text: 'the plan has moved on: reload it', by: 'simon', source: 'tab' });
  assert.deepEqual(sound(planDir), []);
  assert.deepEqual(readdirSync(path.join(planDir, 'replies')), ['done']);
  assert.match(ok(sb(planDir, 'replies')).out, /no replies/);
});

test('the command line reports its usage and refuses unknown commands', () => {
  const cli = path.join(root, 'plan/scripts/plan-state.mjs');
  assert.throws(() => execFileSync(process.execPath, [cli, 'fly'], { stdio: 'pipe' }), (e) => e.status === 2 && /usage: plan-state/.test(e.stderr.toString()));
  const planDir = started('via-cli');
  const out = execFileSync(process.execPath, [cli, 'step', 'S1', 'done', '--note', 'Understood.', '--plan', planDir], { env: { ...process.env, Switchboard__StateDirectory: path.dirname(path.dirname(planDir)) } }).toString();
  assert.match(out, /revision 2/);
  refused(sb(planDir, 'step', 'S2', 'sleeping'), /status must be one of/);
  refused(run(['step', 'S2', 'working'], { now }), /--plan <folder> is required/);
});

test('start follows only the skill\'s own workflow file, so no other file can name where the copy goes', () => {
  refused(sb(path.join(newState(), 'p'), 'start', '--idea', 'x', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-', '--workflow', '/elsewhere.json'), /unknown or incomplete option --workflow/);
});

test('start checks the whole new plan before writing anything', () => {
  const plans = newState();
  refused(sb(path.join(plans, 'Not-An-Id'), 'start', '--idea', 'x', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-'), /the plan id Not-An-Id must match/);
  assert.equal(existsSync(plans), false, 'nothing was written');
});

test('the plan folder must be inside a plans folder, and commands need their ids', () => {
  refused(sb(path.join(scratch, 'elsewhere', 'p'), 'start', '--idea', 'x', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-'), /must be a folder inside <state>\/plans/);
  const planDir = started('ids');
  refused(sb(planDir, 'answer', '--text', 'x'), /answer needs a question id/);
  refused(sb(planDir, 'step'), /step needs a step id/);
  refused(sb(planDir, 'ask'), /ask needs a question id/);
});

test('a plan folder, replies folder or done folder that is a link is refused, and nothing is written through it', () => {
  const plans = newState();
  const outside = path.join(scratch, `outside-${count}`);
  mkdirSync(outside, { recursive: true });
  mkdirSync(plans, { recursive: true });
  symlinkSync(outside, path.join(plans, 'linked'));
  refused(sb(path.join(plans, 'linked'), 'start', '--idea', 'x', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-'), /is a link/);
  assert.deepEqual(readdirSync(outside), []);
  const planDir = inS3('real');
  symlinkSync(planDir, path.join(path.dirname(planDir), 'alias'));
  refused(sb(path.join(path.dirname(planDir), 'alias'), 'step', 'S3', 'done'), /is a link/);
  ok(sb(planDir, 'ask', 'Q-01'));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  replyFrom(planDir, { kind: 'answer', target: 'Q-01', text: 'x' });
  symlinkSync(outside, path.join(planDir, 'replies', 'done'));
  refused(sb(planDir, 'replies'), /replies\/done is a link/);
  assert.deepEqual(readdirSync(outside), []);
  assert.equal(plan(planDir).questions[0].status, 'open', 'nothing was recorded');
});

test('a reply already recorded is only set aside when seen again, so a retry after a failed move is clean', () => {
  const planDir = inS3();
  ok(sb(planDir, 'ask', 'Q-01'));
  ok(sb(planDir, 'ask', 'Q-02'));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  const reply = replyFrom(planDir, { kind: 'answer', target: 'Q-01', text: 'Forgetting to water plants' });
  const name = replyFileName(reply, '0a1b2c3d');
  ok(sb(planDir, 'replies'));
  const recorded = plan(planDir);
  copyFileSync(path.join(planDir, 'replies', 'done', name), path.join(planDir, 'replies', name));
  assert.match(ok(sb(planDir, 'replies')).out, /Q-01: already recorded/);
  assert.deepEqual(plan(planDir), recorded, 'the plan is unchanged');
  assert.deepEqual(readdirSync(path.join(planDir, 'replies')), ['done']);
  assert.equal(readdirSync(path.join(planDir, 'replies', 'done')).length, 2, 'the archived reply is kept, the duplicate set aside beside it');
});

test('a reply over 16 KiB is not read', () => {
  const planDir = inS3();
  ok(sb(planDir, 'ask', 'Q-01'));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  const reply = replyFrom(planDir, { kind: 'answer', target: 'Q-01', text: 'x' });
  const file = path.join(planDir, 'replies', replyFileName(reply, '0a1b2c3d'));
  writeFileSync(file, JSON.stringify(reply) + ' '.repeat(17 * 1024));
  assert.match(ok(sb(planDir, 'replies')).out, /Q-01-r\d+\.json: could not be read/);
  assert.equal(plan(planDir).questions[0].status, 'open');
});

test('when a reply cannot be set aside, the planner is told to run replies again, and the retry is clean', () => {
  const planDir = inS3();
  ok(sb(planDir, 'ask', 'Q-01'));
  ok(sb(planDir, 'ask', 'Q-02'));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  replyFrom(planDir, { kind: 'answer', target: 'Q-01', text: 'x' });
  const done = path.join(planDir, 'replies', 'done');
  mkdirSync(done);
  chmodSync(done, 0o500);
  assert.match(ok(sb(planDir, 'replies')).out, /revision \d+\nwarning: could not set aside the replies.*run replies again/s, 'the save succeeded, so it is not reported as refused');
  assert.equal(plan(planDir).questions[0].status, 'answered');
  chmodSync(done, 0o700);
  assert.match(ok(sb(planDir, 'replies')).out, /Q-01: already recorded/);
  assert.equal(plan(planDir).history.filter((h) => h.target === 'Q-01').length, 1);
});

test('a plan.json edited by hand is checked before anything in it is used', () => {
  const planDir = inS3();
  const file = path.join(planDir, 'plan.json');
  const good = readFileSync(file, 'utf8');
  writeFileSync(file, JSON.stringify({ ...JSON.parse(good), workflow: { name: '../../elsewhere', version: 1 } }));
  refused(sb(planDir, 'ask', 'Q-01'), /plan.json does not match its schema.*\/workflow\/name/s);
  writeFileSync(file, good + ' '.repeat(1024 * 1024));
  refused(sb(planDir, 'ask', 'Q-01'), /plan.json is over 1048576 bytes/);
  const elsewhere = path.join(scratch, `elsewhere-${count}.json`);
  writeFileSync(elsewhere, good);
  rmSync(file);
  symlinkSync(elsewhere, file);
  refused(sb(planDir, 'ask', 'Q-01'), /plan.json is a link/);
});

test('start refuses a _workflows folder that is a link', () => {
  const plans = newState();
  const outside = path.join(scratch, `workflows-${count}`);
  mkdirSync(outside, { recursive: true });
  mkdirSync(plans, { recursive: true });
  symlinkSync(outside, path.join(plans, '_workflows'));
  refused(sb(path.join(plans, 'p'), 'start', '--idea', 'x', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-'), /_workflows is a link/);
  assert.deepEqual(readdirSync(outside), []);
});

test('the plan can wait only in a step that is under way', () => {
  const planDir = inS3();
  refused(sb(planDir, 'wait', 'answers', '--step', 'S4'), /S4 is not under way/);
});

test('a step is marked not applicable only in order, like any other change of step', () => {
  const planDir = inS3();
  refused(sb(planDir, 'step', 'S5', 'notApplicable', '--reason', 'Stack already fixed', '--by', 'simon'), /S4 is not finished/);
});

test('later commands refuse a workflow copy, or its folder, that is a link or too big', () => {
  const planDir = inS3();
  const plans = path.dirname(planDir);
  const copy = path.join(plans, '_workflows', `${workflow.name}-${workflow.version}.json`);
  const before = readFileSync(path.join(planDir, 'plan.json'), 'utf8');
  const elsewhere = path.join(scratch, `workflow-copy-${count}.json`);
  copyFileSync(copy, elsewhere);
  rmSync(copy);
  symlinkSync(elsewhere, copy);
  refused(sb(planDir, 'ask', 'Q-01'), /standard-3.json is a link/);
  rmSync(copy);
  writeFileSync(copy, readFileSync(elsewhere, 'utf8') + ' '.repeat(256 * 1024));
  refused(sb(planDir, 'ask', 'Q-01'), /is over 262144 bytes/);
  rmSync(path.join(plans, '_workflows'), { recursive: true });
  const folder = path.join(scratch, `workflows-folder-${count}`);
  mkdirSync(folder);
  copyFileSync(elsewhere, path.join(folder, `${workflow.name}-${workflow.version}.json`));
  symlinkSync(folder, path.join(plans, '_workflows'));
  refused(sb(planDir, 'ask', 'Q-01'), /_workflows is a link/);
  assert.equal(readFileSync(path.join(planDir, 'plan.json'), 'utf8'), before);
});

test('later commands refuse a workflow copy edited out of shape', () => {
  const planDir = inS3();
  const copy = path.join(path.dirname(planDir), '_workflows', `${workflow.name}-${workflow.version}.json`);
  writeFileSync(copy, JSON.stringify({ ...workflow, steps: 'none' }));
  refused(sb(planDir, 'ask', 'Q-01'), /standard-3.json does not match the workflow schema.*\/steps: must be array/s);
});

test('text that is not JSON in plan.json or the workflow copy is refused, not a crash', () => {
  const planDir = inS3();
  const file = path.join(planDir, 'plan.json');
  const good = readFileSync(file, 'utf8');
  writeFileSync(file, '{ half');
  refused(sb(planDir, 'ask', 'Q-01'), /plan.json could not be read as JSON/);
  writeFileSync(file, good);
  writeFileSync(path.join(path.dirname(planDir), '_workflows', `${workflow.name}-${workflow.version}.json`), '{ half');
  refused(sb(planDir, 'ask', 'Q-01'), /standard-3.json could not be read as JSON/);
});

test('start refuses a workflow copy that is a link, even to the same content, and writes no plan', () => {
  const plans = newState();
  mkdirSync(path.join(plans, '_workflows'), { recursive: true });
  const elsewhere = path.join(scratch, `same-${count}.json`);
  copyFileSync(path.join(root, 'plan/workflow.json'), elsewhere);
  symlinkSync(elsewhere, path.join(plans, '_workflows', `${workflow.name}-${workflow.version}.json`));
  refused(sb(path.join(plans, 'p'), 'start', '--idea', 'x', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-'), /standard-3.json is a link/);
  assert.equal(existsSync(path.join(plans, 'p')), false);
});

test('a change based on a revision that has since moved on is refused, so no change is lost', () => {
  const planDir = inS3();
  const { plan: stale, workflow: wf, seen } = forTests.load(planDir);
  ok(sb(planDir, 'ask', 'Q-01'));
  stale.questions.push({ id: 'Q-02', step: 'S3', text: workflow.questions[1].text, proposed: null, options: [], blocking: true, status: 'open', answer: null, answeredAt: null, source: null });
  assert.throws(() => forTests.save(planDir, stale, wf, now(), seen), /plan.json changed since it was read: run the command again/);
  assert.deepEqual(plan(planDir).questions.map((q) => q.id), ['Q-01']);
});

test('a file where a folder belongs, or a folder where a file belongs, is refused before anything is written', () => {
  const plans = newState();
  mkdirSync(plans, { recursive: true });
  writeFileSync(path.join(plans, 'p'), 'a file');
  refused(sb(path.join(plans, 'p'), 'start', '--idea', 'x', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-'), /p is not a folder/);
  assert.equal(existsSync(path.join(plans, '_workflows')), false);
  writeFileSync(path.join(plans, '_workflows'), 'a file');
  refused(sb(path.join(plans, 'q'), 'start', '--idea', 'x', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-'), /_workflows is not a folder/);
  const planDir = inS3();
  writeFileSync(path.join(planDir, 'replies'), 'a file');
  refused(sb(planDir, 'replies'), /replies is not a folder/);
  rmSync(path.join(planDir, 'replies'));
  mkdirSync(path.join(planDir, 'replies'));
  writeFileSync(path.join(planDir, 'replies', 'done'), 'a file');
  refused(sb(planDir, 'replies'), /done is not a folder/);
  const copy = path.join(path.dirname(planDir), '_workflows', `${workflow.name}-${workflow.version}.json`);
  rmSync(copy);
  mkdirSync(copy);
  refused(sb(planDir, 'ask', 'Q-01'), /standard-3.json is not a file/);
});

test('the plan folder must be in the plans folder of Switchboard\'s own state folder, by real path', () => {
  const planDir = started('anchored');
  const other = path.join(scratch, `other-state-${count}`);
  refused(run(['step', 'S1', 'done', '--plan', planDir], { now, stateDir: other }), /must be a folder inside <state>\/plans/);
  const state = path.join(scratch, `linked-state-${count}`);
  mkdirSync(state);
  symlinkSync(path.dirname(planDir), path.join(state, 'plans'));
  refused(run(['step', 'S1', 'done', '--plan', path.join(state, 'plans', 'anchored')], { now, stateDir: state }), /must be a folder inside <state>\/plans/);
  refused(sb(path.join(path.dirname(planDir), '_workflows'), 'step', 'S1', 'done'), /the plan id _workflows must match/);
});

test('a command waits for no one: while another holds the plan it is refused, and a lock left by a dead process is taken over', () => {
  const planDir = inS3();
  const lockFile = path.join(planDir, '.plan.lock');
  const before = readFileSync(path.join(planDir, 'plan.json'), 'utf8');
  writeFileSync(lockFile, String(process.pid));
  refused(sb(planDir, 'ask', 'Q-01'), /another plan-state command is running on this plan: run the command again/);
  assert.equal(readFileSync(path.join(planDir, 'plan.json'), 'utf8'), before);
  writeFileSync(lockFile, String(spawnSync(process.execPath, ['-e', '0']).pid));
  ok(sb(planDir, 'ask', 'Q-01'));
  assert.equal(existsSync(lockFile), false, 'the lock is released');
});

test('a lock that is not a file with a process number is refused with what to do, not a crash', () => {
  const planDir = inS3();
  const lockFile = path.join(planDir, '.plan.lock');
  mkdirSync(lockFile);
  refused(sb(planDir, 'ask', 'Q-01'), /\.plan\.lock is not a lock file: remove it if no plan-state command is running/);
  rmSync(lockFile, { recursive: true });
  for (const content of ['garbage', '']) {
    writeFileSync(lockFile, content);
    refused(sb(planDir, 'ask', 'Q-01'), /\.plan\.lock does not hold a process number: remove it if no plan-state command is running/);
  }
  rmSync(lockFile);
  ok(sb(planDir, 'ask', 'Q-01'));
});

test('an approval reply while the plan waits for answers is refused into the history and set aside (PS6)', () => {
  const planDir = inS3();
  ok(sb(planDir, 'ask', 'Q-01'));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  const seen = plan(planDir);
  const approve = replyFrom(planDir, { kind: 'approve', target: 'A2' });
  const expected = replyProblems(approve, seen)[0];
  assert.ok(expected);
  ok(sb(planDir, 'replies'));
  const p = plan(planDir);
  assert.deepEqual(p.waitingFor, seen.waitingFor);
  assert.deepEqual([p.history.at(-1).kind, p.history.at(-1).text], ['refused', expected]);
  assert.ok(existsSync(path.join(planDir, 'replies', 'done', replyFileName(approve))));
  assert.deepEqual(sound(planDir), []);
});

test('steps only move forward: a finished step does not go back, and a step is done only once started', () => {
  const planDir = started('forward');
  refused(sb(planDir, 'step', 'S3', 'done'), /S3 has not started/);
  ok(sb(planDir, 'step', 'S1', 'done', '--note', 'Understood.'));
  refused(sb(planDir, 'step', 'S1', 'working'), /S1 is done: reopening a step comes with the A7 changes \(PL3\)/);
  ok(sb(planDir, 'step', 'S2', 'notApplicable', '--reason', 'new repository', '--by', 'planner'));
  refused(sb(planDir, 'step', 'S2', 'working'), /S2 is not applicable: reopening a step comes with the A7 changes/);
});

test('plan.json and an existing workflow copy are read only within their size limits, also when checked again', () => {
  const planDir = started('size-checked');
  const { plan: loaded, workflow: wf, seen } = forTests.load(planDir);
  writeFileSync(path.join(planDir, 'plan.json'), ' '.repeat(1024 * 1024 + 1));
  assert.throws(() => forTests.save(planDir, loaded, wf, now(), seen), /plan\.json is over \d+ bytes/);

  const plans = newState();
  mkdirSync(path.join(plans, '_workflows'), { recursive: true });
  writeFileSync(path.join(plans, '_workflows', `${workflow.name}-${workflow.version}.json`), ' '.repeat(256 * 1024 + 1));
  refused(sb(path.join(plans, 'p'), 'start', '--idea', 'x', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-'), /is over 262144 bytes/);
  assert.equal(existsSync(path.join(plans, 'p')), false);
});

test('a plan.json whose id is not its folder name is refused', () => {
  const planDir = started('folder-name');
  const edited = plan(planDir);
  edited.id = 'another-plan';
  writeFileSync(path.join(planDir, 'plan.json'), JSON.stringify(edited));
  const before = readFileSync(path.join(planDir, 'plan.json'), 'utf8');
  refused(sb(planDir, 'step', 'S1', 'done'), /plan\.json names plan another-plan, not folder-name/);
  assert.equal(readFileSync(path.join(planDir, 'plan.json'), 'utf8'), before);
});

test('a folder or link named like a reply is refused, not passed over', () => {
  const planDir = inS3('reply-kinds');
  mkdirSync(path.join(planDir, 'replies', 'odd.json'), { recursive: true });
  refused(sb(planDir, 'replies'), /odd\.json is not a file/);
  rmSync(path.join(planDir, 'replies', 'odd.json'), { recursive: true });
  symlinkSync(path.join(planDir, 'plan.json'), path.join(planDir, 'replies', 'linked.json'));
  refused(sb(planDir, 'replies'), /linked\.json is a link/);
});

test('an edit to plan.json that keeps its revision is not overwritten', () => {
  const planDir = started('same-revision-edit');
  const { plan: loaded, workflow: wf, seen } = forTests.load(planDir);
  const edited = plan(planDir);
  edited.idea = 'An idea changed by another tool';
  writeFileSync(path.join(planDir, 'plan.json'), JSON.stringify(edited));
  assert.throws(() => forTests.save(planDir, loaded, wf, now(), seen), /plan\.json changed since it was read: run the command again/);
  assert.equal(plan(planDir).idea, 'An idea changed by another tool');
});

test('a reply that acts counts only under the name Switchboard gives it, so one question gets one reply per revision', () => {
  const planDir = inS3('one-reply');
  ok(sb(planDir, 'ask', 'Q-01'));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  const first = replyFrom(planDir, { kind: 'answer', target: 'Q-01', text: 'First' });
  writeFileSync(path.join(planDir, 'replies', 'Q-01-copy.json'), JSON.stringify({ ...first, at: now().toISOString(), text: 'Second' }));
  const result = ok(sb(planDir, 'replies'));
  assert.match(result.out, /Q-01-copy\.json: not named as Switchboard names a reply/);
  assert.equal(plan(planDir).questions[0].answer, 'First');
  assert.ok(existsSync(path.join(planDir, 'replies', 'done', 'Q-01-copy.json')), 'set aside, not acted on');
});

test('a lock file too large to hold a process number is refused without reading it whole', () => {
  const planDir = started('big-lock');
  writeFileSync(path.join(planDir, '.plan.lock'), '1'.repeat(64));
  refused(sb(planDir, 'ask', 'Q-01'), /\.plan\.lock does not hold a process number/);
});

test('the script works when run through a linked folder, as sync-local.sh installs skills', () => {
  const linked = path.join(scratch, 'linked-skill');
  symlinkSync(path.join(root, 'plan'), linked);
  const result = spawnSync(process.execPath, [path.join(linked, 'scripts', 'plan-state.mjs')], { encoding: 'utf8' });
  assert.equal(result.status, 2);
  assert.match(result.stderr, /usage: plan-state/);
});

test('the first start works when the state folder is reached through a link', () => {
  const real = path.join(scratch, 'real-state');
  mkdirSync(real);
  const linkedState = path.join(scratch, 'linked-state');
  symlinkSync(real, linkedState);
  const planDir = path.join(linkedState, 'plans', 'via-link');
  const result = run(['start', '--idea', 'x', '--repo-path', '-', '--repo-name', '-', '--new', '--agent', 'claudeCode', '--terminal', '-', '--plan', planDir], { now, stateDir: linkedState });
  assert.equal(result.code, 0, result.out);
  assert.ok(existsSync(path.join(real, 'plans', 'via-link', 'plan.json')));
});

test('a terminal answer waits until the Plan tab replies are recorded, so none is made stale', () => {
  const planDir = inS3('tab-then-terminal');
  for (const q of workflow.questions) ok(sb(planDir, 'ask', q.id));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  replyFrom(planDir, { kind: 'answer', target: 'Q-01', text: 'From the tab' });
  refused(sb(planDir, 'answer', 'Q-02', '--text', 'From the terminal'), /Simon has replies waiting from the Plan tab: run replies first/);
  ok(sb(planDir, 'replies'));
  ok(sb(planDir, 'answer', 'Q-02', '--text', 'From the terminal'));
  const p = plan(planDir);
  assert.deepEqual(p.questions.slice(0, 2).map((q) => q.answer), ['From the tab', 'From the terminal']);
});

test('a command releases only its own lock', () => {
  const planDir = started('own-lock');
  const release = forTests.lock(planDir);
  writeFileSync(path.join(planDir, '.plan.lock'), '999999');
  release();
  assert.equal(readFileSync(path.join(planDir, '.plan.lock'), 'utf8'), '999999', 'another command\'s lock stays');
  rmSync(path.join(planDir, '.plan.lock'));
});

test('"follow-ups done" typed in the terminal and given in the Plan tab give the same result', () => {
  const inS4 = (id) => {
    const planDir = inS3(id);
    for (const q of workflow.questions) ok(sb(planDir, 'ask', q.id));
    ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
    for (const q of workflow.questions) ok(sb(planDir, 'answer', q.id, '--text', 'Yes'));
    ok(sb(planDir, 'step', 'S3', 'done'));
    ok(sb(planDir, 'step', 'S4', 'working'));
    return planDir;
  };
  const viaTerminal = inS4('done-terminal');
  const viaTab = inS4('done-tab');
  refused(sb(viaTerminal, 'followups-done'), /the plan is not waiting for the follow-up questions to end/);
  for (const planDir of [viaTerminal, viaTab]) ok(sb(planDir, 'wait', 'followUpsDone'));
  assert.match(ok(sb(viaTerminal, 'followups-done')).out, /S4: followUpsDone/);
  replyFrom(viaTab, { kind: 'followUpsDone', target: 'S4' });
  ok(sb(viaTab, 'replies'));
  const shape = (planDir) => {
    const p = plan(planDir);
    return { steps: p.steps.map((s) => s.status), waitingFor: p.waitingFor, last: (({ kind, target, text, by }) => ({ kind, target, text, by }))(p.history.at(-1)) };
  };
  assert.deepEqual(shape(viaTab), shape(viaTerminal));
  assert.equal(plan(viaTerminal).history.at(-1).source, 'terminal');
  ok(sb(viaTerminal, 'step', 'S4', 'done'));
});

test('Simon leaving a follow-up question for later decides it does not block, so the questions can end (IDEA-05)', () => {
  const planDir = inS3('blocking-follow-up');
  for (const q of workflow.questions) ok(sb(planDir, 'ask', q.id));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  for (const q of workflow.questions) ok(sb(planDir, 'answer', q.id, '--text', 'Yes'));
  ok(sb(planDir, 'step', 'S3', 'done'));
  ok(sb(planDir, 'step', 'S4', 'working'));
  ok(sb(planDir, 'ask', 'F-01', '--text', 'Email or web push?'));
  ok(sb(planDir, 'ask', 'F-02', '--text', 'Seasonal intervals?', '--not-blocking'));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S4'));
  ok(sb(planDir, 'answer', 'F-01', '--status', 'later'));
  ok(sb(planDir, 'answer', 'F-02', '--status', 'later'));
  assert.deepEqual(plan(planDir).questions.filter((q) => q.step === 'S4').map((q) => q.blocking), [false, false], 'Simon leaving a follow-up for later decides it does not block (IDEA-05)');
  ok(sb(planDir, 'wait', 'followUpsDone'));
});

test('S3 and S4 move only by the rules: each wait has something to wait for, and S4 ends only after Simon says so', () => {
  const inS4 = (id) => {
    const planDir = inS3(id);
    for (const q of workflow.questions) ok(sb(planDir, 'ask', q.id));
    ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
    for (const q of workflow.questions) ok(sb(planDir, 'answer', q.id, '--text', 'Yes'));
    refused(sb(planDir, 'wait', 'answers', '--step', 'S3'), /S3 has no question open or left for later to wait for/);
    ok(sb(planDir, 'step', 'S3', 'done'));
    ok(sb(planDir, 'step', 'S4', 'working'));
    return planDir;
  };
  const planDir = inS4('s4-rules');
  const cases = [
    [['wait', 'answers', '--step', 'S4'], /S4 has no question open to wait for/],
    [['step', 'S4', 'done'], /S4 is done only after Simon says the follow-up questions are done/],
  ];
  for (const [args, reason] of cases) refused(sb(planDir, ...args), reason);
  ok(sb(planDir, 'ask', 'F-01', '--text', 'Offline reminders?', '--not-blocking'));
  refused(sb(planDir, 'wait', 'followUpsDone'), /F-01 is not answered: wait for its answer before the follow-up questions can end/);
  refused(sb(planDir, 'step', 'S4', 'done'), /S4 is done only after Simon says the follow-up questions are done/);
  ok(sb(planDir, 'wait', 'answers', '--step', 'S4'));
  ok(sb(planDir, 'answer', 'F-01', '--status', 'later'));
  ok(sb(planDir, 'wait', 'followUpsDone'));
  ok(sb(planDir, 'followups-done'));
  refused(sb(planDir, 'ask', 'F-02', '--text', 'One more after he said done'), /Simon said the follow-up questions are done: S4 has no new question after that/);
  ok(sb(planDir, 'step', 'S4', 'done'));

  const none = inS4('no-follow-ups');
  ok(sb(none, 'wait', 'followUpsDone'));
  ok(sb(none, 'followups-done'));
  ok(sb(none, 'step', 'S4', 'done'));
});

test('intake and the questions are never skipped: S1, S3 and S4 cannot be marked not applicable', () => {
  const fresh = started('no-skip-s1');
  refused(sb(fresh, 'step', 'S1', 'notApplicable', '--reason', 'x', '--by', 'simon'), /S1 cannot be marked not applicable: every plan goes through it/);
  const planDir = inS3('no-skip');
  refused(sb(planDir, 'step', 'S3', 'notApplicable', '--reason', 'x', '--by', 'simon'), /S3 cannot be marked not applicable: every plan goes through it/);
  for (const q of workflow.questions) ok(sb(planDir, 'ask', q.id));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  for (const q of workflow.questions) ok(sb(planDir, 'answer', q.id, '--text', 'Yes'));
  ok(sb(planDir, 'step', 'S3', 'done'));
  ok(sb(planDir, 'step', 'S4', 'working'));
  refused(sb(planDir, 'step', 'S4', 'notApplicable', '--reason', 'none needed', '--by', 'simon'), /S4 cannot be marked not applicable: every plan goes through it/);
});

test('in S4 a question that does not block, left for later, is not waited for again (IDEA-05)', () => {
  const planDir = inS3('s4-later');
  for (const q of workflow.questions) ok(sb(planDir, 'ask', q.id));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  for (const q of workflow.questions) ok(sb(planDir, 'answer', q.id, '--text', 'Yes'));
  ok(sb(planDir, 'step', 'S3', 'done'));
  ok(sb(planDir, 'step', 'S4', 'working'));
  ok(sb(planDir, 'ask', 'F-01', '--text', 'Seasons?', '--not-blocking'));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S4'));
  ok(sb(planDir, 'answer', 'F-01', '--status', 'later'));
  refused(sb(planDir, 'wait', 'answers', '--step', 'S4'), /S4 has no question open to wait for/);
  ok(sb(planDir, 'wait', 'followUpsDone'));
});

test('"more follow-ups" from the Plan tab or the terminal ends the wait with his question, and opens a new round', () => {
  const inS4Waiting = (id) => {
    const planDir = inS3(id);
    for (const q of workflow.questions) ok(sb(planDir, 'ask', q.id));
    ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
    for (const q of workflow.questions) ok(sb(planDir, 'answer', q.id, '--text', 'Yes'));
    ok(sb(planDir, 'step', 'S3', 'done'));
    ok(sb(planDir, 'step', 'S4', 'working'));
    ok(sb(planDir, 'wait', 'followUpsDone'));
    return planDir;
  };
  const viaTerminal = inS4Waiting('more-terminal');
  const viaTab = inS4Waiting('more-tab');
  refused(sb(viaTerminal, 'more-follow-ups'), /more-follow-ups needs --text/);
  assert.match(ok(sb(viaTerminal, 'more-follow-ups', '--text', 'What about offline reminders?')).out, /S4: moreFollowUps/);
  replyFrom(viaTab, { kind: 'moreFollowUps', target: 'S4', text: 'What about offline reminders?' });
  ok(sb(viaTab, 'replies'));
  const shape = (planDir) => {
    const p = plan(planDir);
    return { s4: p.steps[3].status, waitingFor: p.waitingFor, last: (({ kind, target, text, by }) => ({ kind, target, text, by }))(p.history.at(-1)) };
  };
  assert.deepEqual(shape(viaTab), shape(viaTerminal));
  assert.deepEqual(shape(viaTerminal), { s4: 'working', waitingFor: null, last: { kind: 'moreFollowUps', target: 'S4', text: 'What about offline reminders?', by: 'simon' } });
  refused(sb(viaTerminal, 'step', 'S4', 'done'), /S4 is done only after Simon says the follow-up questions are done/);
  ok(sb(viaTerminal, 'ask', 'F-01', '--text', 'Offline reminders: by email when back online?'));
  ok(sb(viaTerminal, 'wait', 'answers', '--step', 'S4'));
  ok(sb(viaTerminal, 'answer', 'F-01', '--text', 'Yes'));
  ok(sb(viaTerminal, 'wait', 'followUpsDone'));
  ok(sb(viaTerminal, 'followups-done'));
  ok(sb(viaTerminal, 'step', 'S4', 'done'));
});

test('S2 follows the repository: skipped only for a new one, and scanned for an existing one (IDEA-02)', () => {
  const fresh = started('new-repo');
  ok(sb(fresh, 'step', 'S1', 'done', '--note', 'Understood.'));
  refused(sb(fresh, 'step', 'S2', 'working'), /S2 is not applicable to a new repository: mark it notApplicable/);
  ok(sb(fresh, 'step', 'S2', 'notApplicable', '--reason', 'new repository', '--by', 'planner'));
  const plans = newState();
  const existing = path.join(plans, 'existing-repo');
  ok(sb(existing, 'start', '--idea', 'x', '--repo-path', root, '--repo-name', 'tinyrobotcompany/custom-skills', '--existing', '--agent', 'claudeCode', '--terminal', '-'));
  ok(sb(existing, 'step', 'S1', 'done', '--note', 'Understood.'));
  refused(sb(existing, 'step', 'S2', 'notApplicable', '--reason', 'x', '--by', 'planner'), /S2 scans an existing repository: it is not applicable only to a new one/);
  ok(sb(existing, 'step', 'S2', 'working'));
});

test('after Simon asks for another follow-up, the planner asks one before waiting for "done" again', () => {
  const planDir = inS3('ask-his-question');
  for (const q of workflow.questions) ok(sb(planDir, 'ask', q.id));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  for (const q of workflow.questions) ok(sb(planDir, 'answer', q.id, '--text', 'Yes'));
  ok(sb(planDir, 'step', 'S3', 'done'));
  ok(sb(planDir, 'step', 'S4', 'working'));
  ok(sb(planDir, 'wait', 'followUpsDone'));
  ok(sb(planDir, 'more-follow-ups', '--text', 'What about holidays?'));
  refused(sb(planDir, 'wait', 'followUpsDone'), /Simon asked for another follow-up question: ask it before waiting for him to say he is done/);
  ok(sb(planDir, 'ask', 'F-01', '--text', 'Pause reminders on holiday?'));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S4'));
  ok(sb(planDir, 'answer', 'F-01', '--text', 'Yes'));
  ok(sb(planDir, 'wait', 'followUpsDone'));
});

test('times are compared as moments, so a reply written with a time-zone offset is ordered and checked right', () => {
  const planDir = inS3('offsets');
  for (const q of workflow.questions) ok(sb(planDir, 'ask', q.id));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  for (const q of workflow.questions) ok(sb(planDir, 'answer', q.id, '--text', 'Yes'));
  ok(sb(planDir, 'step', 'S3', 'done'));
  ok(sb(planDir, 'step', 'S4', 'working'));
  ok(sb(planDir, 'wait', 'followUpsDone'));
  replyFrom(planDir, { kind: 'moreFollowUps', target: 'S4', text: 'Holidays?', at: '2099-01-01T10:00:00+09:00' });
  ok(sb(planDir, 'replies'));
  ok(sb(planDir, 'ask', 'F-01', '--text', 'Pause on holiday?'));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S4'));
  const answeredAt = run(['answer', 'F-01', '--text', 'Yes', '--plan', planDir], { now: () => new Date('2099-01-01T02:00:00Z'), stateDir: path.dirname(path.dirname(planDir)) });
  assert.equal(answeredAt.code, 0, answeredAt.out);
  ok(sb(planDir, 'wait', 'followUpsDone'));
});

test('the planner skips no step but S2 for a new repository; the terminal cannot skip S5 even for Simon (WF-02, WF-05)', () => {
  const planDir = inS3('planner-skips');
  for (const q of workflow.questions) ok(sb(planDir, 'ask', q.id));
  ok(sb(planDir, 'wait', 'answers', '--step', 'S3'));
  for (const q of workflow.questions) ok(sb(planDir, 'answer', q.id, '--text', 'Yes'));
  ok(sb(planDir, 'step', 'S3', 'done'));
  ok(sb(planDir, 'step', 'S4', 'working'));
  ok(sb(planDir, 'wait', 'followUpsDone'));
  ok(sb(planDir, 'followups-done'));
  ok(sb(planDir, 'step', 'S4', 'done'));
  refused(sb(planDir, 'step', 'S5', 'notApplicable', '--reason', 'Simon is in a hurry', '--by', 'planner'), /only Simon decides that S5 is not applicable: --by simon/);
  refused(sb(planDir, 'step', 'S5', 'notApplicable', '--reason', 'Stack fixed by the customer', '--by', 'simon'), /Plan tab/);
});

test('an existing repository is started with its local path, so S2 can scan it', () => {
  const plans = newState();
  refused(sb(path.join(plans, 'no-path'), 'start', '--idea', 'x', '--repo-path', '-', '--repo-name', 'tinyrobotcompany/custom-skills', '--existing', '--agent', 'claudeCode', '--terminal', '-'), /an existing repository needs --repo-path, its local checkout, for the scan in S2/);
});

test('each step records what its exit needs: S1 the idea restated, S2 the scan notes, S3 the base questions in order', () => {
  const plans = newState();
  const planDir = path.join(plans, 'exits');
  ok(sb(planDir, 'start', '--idea', 'x', '--repo-path', root, '--repo-name', 'tinyrobotcompany/custom-skills', '--existing', '--agent', 'claudeCode', '--terminal', '-'));
  const cases = [
    [['step', 'S1', 'done'], /S1 is done with the idea restated in one paragraph: --note/],
    [['step', 'S1', 'done', '--note', 'Understood: x.'], null],
    [['step', 'S2', 'working'], null],
    [['step', 'S2', 'done'], /S2 is done with its scan notes: --note/],
    [['step', 'S2', 'done', '--note', 'README and ADRs read.'], null],
    [['step', 'S3', 'working'], null],
    [['ask', 'Q-02'], /ask the base questions in order: Q-01 comes next/],
    [['ask', 'Q-01'], null],
    [['ask', 'Q-02'], null],
  ];
  for (const [args, reason] of cases) {
    if (reason) refused(sb(planDir, ...args), reason);
    else ok(sb(planDir, ...args));
  }
});

test('PTC12 one count and next action for a batch, excluding refused replies and repeat reads', () => {
  const dir = inS3('clarity');
  for (const id of ['Q-01', 'Q-02', 'Q-03']) ok(sb(dir, 'ask', id));
  ok(sb(dir, 'wait', 'answers', '--step', 'S3'));
  for (const target of ['Q-01','Q-02']) replyFrom(dir, { kind: 'answer', target, text: 'Web' });
  replyFrom(dir, {kind: 'answer', target: 'Q-03', text: 'old', revision: plan(dir).revision - 1});
  const lines = ok(sb(dir, 'replies')).out.split('\n').filter(line => /Next:/i.test(line));
  assert.equal(lines.length, 1);
  assert.match(lines[0], /Read 2 answers\. Next: .*1 .*question.*Plan tab/i);
  assert.doesNotMatch(ok(sb(dir, 'replies')).out, /Read .*answer/);
});

test('PTC12 complete base round, one follow-up and confirmation each name their actual next action', () => {
  const dir = inS3('next-action');
  for (const q of workflow.questions) ok(sb(dir, 'ask', q.id));
  ok(sb(dir, 'wait', 'answers', '--step', 'S3'));
  for (const q of workflow.questions) replyFrom(dir, {kind: 'answer', target: q.id, text: 'Web'});
  const base = ok(sb(dir, 'replies')).out;
  ok(sb(dir, 'step', 'S3', 'done'));
  ok(sb(dir, 'step', 'S4', 'working'));
  ok(sb(dir, 'ask', 'F-01', '--text', 'Which plants?'));
  ok(sb(dir, 'wait', 'answers', '--step', 'S4'));
  replyFrom(dir, {kind: 'answer', target: 'F-01', text: 'All'});
  const follow = ok(sb(dir, 'replies')).out;
  ok(sb(dir, 'wait', 'followUpsDone'));
  replyFrom(dir, {kind: 'followUpsDone', target: 'S4'});
  const done = ok(sb(dir, 'replies')).out;
  assert.match(base, new RegExp('Read ' + workflow.questions.length + ' answers[.] Next: .*follow-up', 'i'));
  assert.match(follow, /Read 1 answer\. Next: .*follow-up/i);
  assert.match(done, /Next: .*stack review/i);
  for (const output of [base,follow,done]) {
    assert.equal(output.split('\n').filter(line => /Next:/.test(line)).length, 1);
    assert.doesNotMatch(output, /(?:answer|approve|reply|type).*?(?:terminal|here)/i);
  }
});
