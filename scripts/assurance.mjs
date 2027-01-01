import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const blocked = reason => ({ status: 'blocked', reason });
const text = value => typeof value === 'string' && value.trim().length > 0;
const hash = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const commit = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
const agents = ['claude', 'codex'];

export function fields(value, names) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    && Object.keys(value).length === names.length && names.every(name => Object.hasOwn(value, name));
}

function validContext(context) {
  return fields(context, ['version','repository','task','base','head','spec','risk','author'])
    && context.version === 1 && context.risk === 'high' && agents.includes(context.author)
    && text(context.repository) && text(context.task) && hash(context.spec)
    && commit(context.base) && commit(context.head) && context.base !== context.head;
}

function validScenario(test) {
  return fields(test, ['rule','test','kind','expected','fixtures','beforeSource','afterSource'])
    && text(test.rule) && text(test.test) && text(test.expected)
    && hash(test.fixtures) && hash(test.beforeSource) && hash(test.afterSource)
    && ['change','existing'].includes(test.kind)
    && (test.kind === 'existing') === (test.beforeSource === test.afterSource);
}

const pass = {count: 1, result: 'passed', failure: null};

function checkRuns(tests, runs) {
  if (!Array.isArray(tests) || !tests.length || !Array.isArray(runs) || tests.length !== runs.length) {
    return 'Expected one run pair per declared scenario';
  }
  const names = new Set();
  for (const [i, test] of tests.entries()) {
    if (!validScenario(test) || names.has(test.test)) return `Invalid or repeated scenario at index ${i}`;
    names.add(test.test);
    const {before, after, ...identity} = runs[i] ?? {};
    if (!isDeepStrictEqual(identity, test)) return `Scenario or fixtures differ at index ${i}`;
    const baseline = test.kind === 'change' ? {count: 1, result: 'failed', failure: test.expected} : pass;
    if (!isDeepStrictEqual(before, baseline)) return `Unexpected baseline at index ${i}`;
    if (!isDeepStrictEqual(after, pass)) return `Expected one passing test at index ${i}`;
  }
}

export function validAnswer(answer, tests) {
  return fields(answer, ['confirmed','gaps','tests'])
    && Object.values(answer).every(list => Array.isArray(list) && list.every(text))
    && isDeepStrictEqual(answer.tests, tests.map(test => test.test));
}

function checkReviews({assignments, context, tests}, reviews) {
  const purposes = ['design','implementation'];
  if (!Array.isArray(assignments) || assignments.length !== purposes.length
      || !Array.isArray(reviews) || reviews.length !== purposes.length) {
    return blocked('Expected design and implementation assignments and reviews');
  }
  let pending = false;
  for (const [i, purpose] of purposes.entries()) {
    const assignment = assignments[i];
    if (!fields(assignment, ['purpose','reviewer','approval','attempt'])
        || assignment.purpose !== purpose || !text(assignment.approval)
        || (i > 0 && assignment.approval === assignments[0].approval)
        || !Number.isSafeInteger(assignment.attempt) || assignment.attempt < 1
        || !agents.includes(assignment.reviewer) || assignment.reviewer === context.author) {
      return blocked(`Invalid or non-independent ${purpose} assignment`);
    }
    const {answer, ...identity} = reviews[i] ?? {};
    if (!isDeepStrictEqual(identity, assignment)) return blocked(`Unmatched ${purpose} assignment`);
    const response = parse(answer);
    if (!validAnswer(response, tests)) return blocked(`Invalid ${purpose} answer or test list`);
    if (response.confirmed.length || response.gaps.length) pending = true;
  }
  if (pending) return {status: 'needs-assessment', reason: 'Unresolved review findings or gaps'};
  return {status: 'verified', reason: 'Record matches supplied reference only'};
}

export function parse(input) {
  try {
    const raw = Buffer.isBuffer(input) ? new TextDecoder('utf-8', { fatal: true }).decode(input) : input;
    if (typeof raw !== 'string') return null;
    const value = JSON.parse(raw);
    // JSON.parse collapses duplicate keys. Count member separators outside strings
    // before and after the round trip, including keys written with escape sequences.
    const members = json => json.replace(/"(?:[^"\\]|\\.)*"/g, '').split(':').length;
    return members(raw) === members(JSON.stringify(value)) ? value : null;
  } catch {
    return null;
  }
}

export function assess(reference, data) {
  if (!fields(reference, ['context','tests','assignments','sha256']) || !validContext(reference.context)) {
    return blocked('Invalid reference or unsupported policy');
  }
  const sha256 = createHash('sha256').update(data).digest('hex');
  if (sha256 !== reference.sha256) return blocked('Record digest mismatch');
  const record = parse(data);
  if (!fields(record, ['context','runs','reviews']) || !isDeepStrictEqual(record.context, reference.context)) {
    return blocked('Invalid record or mismatched task, revision or scope');
  }
  const failure = checkRuns(reference.tests, record.runs);
  if (failure) return blocked(failure);
  return checkReviews(reference, record.reviews);
}

function main(args) {
  if (args.length !== 2) return blocked('Usage: node scripts/assurance.mjs REFERENCE RECORD');
  try {
    return assess(parse(readFileSync(args[0])), readFileSync(args[1]));
  } catch {
    return blocked('Cannot read input files');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const decision = main(process.argv.slice(2));
  console.log(JSON.stringify(decision));
  process.exitCode = {verified: 0, blocked: 1, 'needs-assessment': 2}[decision.status];
}
