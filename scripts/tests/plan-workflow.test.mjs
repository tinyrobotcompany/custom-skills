import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const workflow = JSON.parse(readFileSync('plan/workflow.json', 'utf8'));
const schema = JSON.parse(readFileSync('plan/workflow.schema.json', 'utf8'));
const groups = schema.properties.questions.items.properties.group.enum;

test('PTC11 the workflow is version 3 of the standard workflow', () => {
  assert.equal(workflow.name, 'standard');
  assert.equal(workflow.version, 3);
});

test('it has exactly the top-level fields its schema allows', () => {
  const allowed = Object.keys(schema.properties);
  for (const key of Object.keys(workflow)) assert.ok(allowed.includes(key), `unexpected field ${key}`);
  for (const key of schema.required) assert.ok(key in workflow, `missing field ${key}`);
});

test('every step, approval and question has exactly its schema fields, none empty', () => {
  for (const [list, items] of [['steps', workflow.steps], ['approvals', workflow.approvals], ['questions', workflow.questions]]) {
    const shape = schema.properties[list].items;
    for (const item of items) {
      assert.deepEqual(Object.keys(item).sort(), [...shape.required].sort(), `${list} ${item.id}`);
      for (const [key, value] of Object.entries(item)) if (typeof value === 'string') assert.ok(value.trim(), `${item.id}.${key} is empty`);
    }
  }
});

test('the twelve steps run S1 to S12 in order, and only S11 and S12 repeat', () => {
  assert.deepEqual(workflow.steps.map(s => s.id), Array.from({ length: 12 }, (_, i) => `S${i + 1}`));
  assert.deepEqual(workflow.steps.filter(s => s.repeats).map(s => s.id), ['S11', 'S12']);
  assert.deepEqual(workflow.rules.onceOnly, workflow.steps.filter(s => !s.repeats).map(s => s.id));
});

test('approvals A1 to A7 each close exactly one step, and that step names it', () => {
  assert.deepEqual(workflow.approvals.map(a => a.id), ['A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7']);
  for (const approval of workflow.approvals) {
    const step = workflow.steps.find(s => s.id === approval.step);
    assert.ok(step, `${approval.id} names an unknown step`);
    assert.equal(step.approval, approval.id);
    assert.match(step.exit, new RegExp(`^${approval.id}: `));
  }
  const named = workflow.steps.filter(s => s.approval).map(s => s.approval);
  assert.deepEqual(named, workflow.approvals.map(a => a.id));
});

test('the 21 base questions are numbered Q-01 to Q-21, asked in S3, grouped in order', () => {
  assert.deepEqual(workflow.questions.map(q => q.id), Array.from({ length: 21 }, (_, i) => `Q-${String(i + 1).padStart(2, '0')}`));
  assert.ok(workflow.questions.every(q => q.step === 'S3'));
  const order = workflow.questions.map(q => groups.indexOf(q.group));
  assert.ok(order.every(i => i >= 0), 'unknown group');
  assert.deepEqual(order, [...order].sort((a, b) => a - b), 'groups are out of order');
  assert.equal(workflow.steps.find(s => s.id === 'S3').name, 'Base questions');
});

test('the rules that protect Simon\'s approvals are switched on', () => {
  assert.equal(workflow.rules.stepsInOrder, true);
  assert.equal(workflow.rules.notApplicableNeedsReason, true);
  assert.equal(workflow.rules.baseQuestionsBeforeFollowUps, true);
});

// Simon, 2026-12-16: the planner never asks him to answer in the terminal. The workflow the planner follows must not
// either: S3 offers a proposed answer in the Plan tab instead of asking him to confirm it (local review of #57).
test('no workflow step asks Simon to confirm an answer outside the Plan tab', () => {
  const s3 = workflow.steps.find((step) => step.id === 'S3');
  assert.doesNotMatch(s3.does, /asks Simon to confirm/);
  assert.match(s3.does, /Plan tab/);
});

test('PTC11 each instruction names the action and where, directly to the reader', () => {
  const actions = [/^review.*tech stack.*approve.*changes/i, /^review.*PRD.*approve.*changes/i,
    /^merge/i, /^merge/i, /^review.*backlog/i, /start.*agent.*merge/i, /^review.*change/i];
  for (const [i, {what}] of workflow.approvals.entries()) {
    assert.doesNotMatch(what, /Simon|the owner|the user/i);
    assert.match(what, actions[i]);
    assert.match(what, [2,3,5].includes(i) ? /GitHub/ : /Plan tab/);
  }
});
