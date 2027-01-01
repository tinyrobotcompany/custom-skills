import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

import { assess } from '../assurance.mjs';

const cli = fileURLToPath(new URL('../assurance.mjs', import.meta.url));
const example = name => fileURLToPath(new URL('../../docs/examples/assurance/' + name + '.json', import.meta.url));
const read = name => readFileSync(example(name), 'utf8');
const digest = data => createHash('sha256').update(data).digest('hex');

test('offline command accepts a complete record and reports invalid inputs as blocked', () => {
  for (const [args, status, outcome] of [
    [[example('reference'), example('record')], 0, 'verified'],
    [[], 1, 'blocked'],
    [[example('reference'), cli], 1, 'blocked'],
    [[cli + '.missing', example('record')], 1, 'blocked'],
  ]) {
    const run = spawnSync(process.execPath, [cli, ...args], {encoding:'utf8'});
    assert.match(run.stdout, /"status"/, 'expected a structured decision');
    assert.equal(run.status, status);
    assert.equal(JSON.parse(run.stdout).status, outcome);
  }
});

function check(edit, expected = 'blocked') {
  const reference = JSON.parse(read('reference'));
  const record = JSON.parse(read('record'));
  edit(record, reference);
  const bytes = Buffer.from(JSON.stringify(record));
  reference.sha256 = digest(bytes); // isolate content checks from the byte comparison
  const result = assess(reference, bytes);
  assert.equal(result.status, expected, edit.toString());
  assert.ok(result.reason);
}

test('reference pins exact bytes, scope and policy', () => {
  const ref = JSON.parse(read('reference'));
  assert.equal(assess(ref, read('record') + ' ').status, 'blocked');
  assert.equal(assess({...ref,sha256:digest('{')}, '{').status, 'blocked');
  for (const key of Object.keys(ref.context)) check(r => { delete r.context[key]; });
  for (const key of ['repository','task','base','head','risk','author','spec']) {
    check(r => { r.context[key] = 'f'.repeat(r.context[key].length); });
  }
  for (const field of ['context','runs','reviews']) check(r => { r[field] = null; });
  for (const field of ['context','tests','assignments']) check((r, ref) => { ref[field] = null; });
  check((r, ref) => { r.context.version = ref.context.version = 2; });
  check((r, ref) => { r.context.risk = ref.context.risk = 'unknown'; });
  check((r, ref) => { r.context.head = ref.context.head = 'short'; });
  check(r => { r.verified = true; });
});

test('one distinct named test for each declared scenario, including baseline safeguards', () => {
  check(() => {}, 'verified');
  check(r => r.runs.pop());
  check(r => r.runs.push(r.runs[0]));
  check((r, ref) => { r.runs = ref.tests = []; });
  check((r, ref) => { r.runs[1] = r.runs[0]; ref.tests[1] = ref.tests[0]; });
  for (const i of [0,1]) {
    for (const key of Object.keys(JSON.parse(read('reference')).tests[i])) {
      check(r => { delete r.runs[i][key]; });
    }
    for (const stage of ['before','after']) {
      for (const count of [0,2,'1']) check(r => { r.runs[i][stage].count = count; });
      check(r => { r.runs[i][stage].result = 'skipped'; });
      check(r => { r.runs[i][stage].failure = 'missing module'; });
    }
    check((r, ref) => { r.runs[i].afterSource = ref.tests[i].afterSource = '1'.repeat(64); },
      i === 0 ? 'blocked' : 'verified');
  }
  check(r => { r.runs[0].before = r.runs[0].after; });
  check((r, ref) => { r.runs[1].afterSource = ref.tests[1].afterSource = '3'.repeat(64); });
  check((r, ref) => { r.runs[1].expected = ref.tests[1].expected = ' '; });
});

test('independent approved attempts cover both review purposes', () => {
  check(r => r.reviews.pop());
  check((r, ref) => { r.reviews.pop(); ref.assignments.pop(); });
  check((r, ref) => { r.reviews[1] = r.reviews[0]; ref.assignments[1] = ref.assignments[0]; });
  for (const i of [0,1]) {
    for (const key of ['purpose','reviewer','approval','attempt']) check(r => { delete r.reviews[i][key]; });
    check(r => { r.reviews[i].attempt++; });
    check((r, ref) => { r.reviews[i].reviewer = ref.assignments[i].reviewer = 'codex'; });
    check((r, ref) => { r.reviews[i].approval = ref.assignments[i].approval = ''; });
    check((r, ref) => { r.reviews[i].attempt = ref.assignments[i].attempt = 0; });
  }
  check((r, ref) => { r.reviews[1].approval = ref.assignments[1].approval = ref.assignments[0].approval; });
});

test('strict answers and unresolved issues cannot silently pass', () => {
  for (const answer of ['{}','null','not JSON','```json\n{}\n```']) check(r => { r.reviews[0].answer = answer; });
  for (const key of ['confirmed','gaps','tests']) {
    for (const value of [null, [' '], [1], 'ok']) check(r => {
      const review = r.reviews[0];
      review.answer = JSON.stringify({...JSON.parse(review.answer),[key]:value});
    });
  }
  for (const key of ['confirmed','gaps']) check(r => {
    const review = r.reviews[0];
    review.answer = JSON.stringify({...JSON.parse(review.answer),[key]:['verify release retry']});
  }, 'needs-assessment');
  check(r => { r.reviews[0].answer = '{"confirmed":[],"gaps":[],"tests":["unmapped"]}'; });
  check(r => {
    r.reviews[0].answer = JSON.stringify({...JSON.parse(r.reviews[0].answer),gaps:['question']});
    r.reviews[1].answer = '{}';
  });
});

test('ambiguous answers and malformed UTF-8 cannot hide a finding', () => {
  check(r => {
    const review = r.reviews[0];
    review.answer = '{"confirmed":["missing approval"],' + review.answer.slice(1);
  });
});

test('invalid UTF-8 bytes are rejected before comparison', () => {
  const record = JSON.parse(read('record'));
  const ref = JSON.parse(read('reference'));
  record.context.task = "?";
  ref.context.task = '\uFFFD';
  const data = Buffer.from(JSON.stringify(record));
  data[data.indexOf('?')] = 255;
  ref.sha256 = digest(data);
  assert.equal(assess(ref, data).status, 'blocked');
});

test('same rules apply to Claude authors with Codex reviewers', () => {
  check((r, ref) => {
    r.context.author = ref.context.author = 'claude';
    for (const assignment of [...r.reviews, ...ref.assignments]) assignment.reviewer = 'codex';
  }, 'verified');
});
