import { test } from 'node:test';
import assert from 'node:assert/strict';
import { generateKeyPairSync, sign } from 'node:crypto';
import { issue, verifyReceipt } from '../assurance-receipt.mjs';
import { readFileSync, mkdirSync, mkdtempSync, writeFileSync, chmodSync, symlinkSync, rmSync, realpathSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

const read = name => JSON.parse(readFileSync(new URL('../../docs/examples/assurance/' + name + '.json', import.meta.url)));
const keys = generateKeyPairSync('ed25519');
const other = generateKeyPairSync('ed25519');

function fixture() {
  const {context, tests, assignments} = read('reference');
  const {runs, reviews} = read('record');
  return {
    policy: {context, tests, assignments},
    results: {context: structuredClone(context), runs},
    responses: {context: structuredClone(context), reviews}
  };
}

test('issuer assembles a passing record and independent verification requires the pinned key', () => {
  const {policy, results, responses} = fixture();
  const receipt = issue(policy, results, responses, keys.privateKey);
  assert.deepEqual(receipt.record, read('record'));
  assert.equal(verifyReceipt(policy, receipt, keys.publicKey).status, 'verified');
  assert.equal(verifyReceipt(policy, receipt, other.publicKey).status, 'blocked');
  assert.equal(verifyReceipt(policy, receipt, keys.privateKey).status, 'blocked');
});

test('issuer refuses incomplete, stale or unresolved observations', () => {
  for (const edit of [
    f => f.results.runs.pop(),
    f => { f.results.runs[0].before.count = 0; },
    f => { f.responses.reviews[0].answer = 'invalid'; },
    f => { f.responses.reviews[0].answer = f.responses.reviews[0].answer.replace('"gaps":[]','"gaps":["pending"]'); },
    f => { f.responses.reviews[1].attempt++; },
    f => { f.policy.context.risk = 'low'; },
    ...['results','responses'].flatMap(source => [
      f => { f[source].context.head = 'e'.repeat(40); },
      f => { f[source].extra = true; },
    ]),
  ]) {
    const f = fixture();
    edit(f);
    assert.throws(() => issue(f.policy, f.results, f.responses, keys.privateKey), /refused/, edit.toString());
  }
});

test('each policy field and receipt contents are bound to the signature', () => {
  const {policy, results, responses} = fixture();
  const receipt = issue(policy, results, responses, keys.privateKey);
  for (const field of Object.keys(policy.context)) {
    const changed = structuredClone(policy);
    changed.context[field] = 'different';
    assert.equal(verifyReceipt(changed, receipt, keys.publicKey).status, 'blocked', field);
  }
  for (const edit of [
    r => { r.signature += '='; },
    r => { r.record.runs[0].before.count++; },
    r => { r.record.reviews[0].answer += ' '; },
    r => { r.publicKey = 'untrusted'; },
    r => { delete r.signature; },
  ]) {
    const copy = structuredClone(receipt);
    edit(copy);
    assert.equal(verifyReceipt(policy, copy, keys.publicKey).status, 'blocked', edit.toString());
  }
});

test('unsupported signing identities cannot issue receipts', () => {
  const {policy, results, responses} = fixture();
  assert.throws(() => issue(policy, results, responses, generateKeyPairSync('ed448').privateKey), /refused/);
});

function workspace(t) {
  const parent = fileURLToPath(new URL('../../.artifacts/', import.meta.url));
  mkdirSync(parent, {recursive:true});
  const dir = mkdtempSync(join(realpathSync(parent), 'issuer-'));
  t.after(() => rmSync(dir, {recursive:true, force:true}));
  const {policy, results, responses} = fixture();
  const files = {
    'policy.json': JSON.stringify(policy),
    'results.json': JSON.stringify(results),
    'responses.json': JSON.stringify(responses),
    'issuer.pem': keys.privateKey.export({format:'pem', type:'pkcs8'}),
    'public.pem': keys.publicKey.export({format:'pem', type:'spki'}),
  };
  for (const [name, data] of Object.entries(files)) writeFileSync(join(dir, name), data, {mode:0o600});
  return dir;
}

function run(dir, ...args) {
  const cli = fileURLToPath(new URL('../assurance-receipt.mjs', import.meta.url));
  const result = spawnSync(process.execPath, [cli, ...args], {cwd:dir, encoding:'utf8'});
  assert.equal(result.stderr, '');
  assert.doesNotMatch(result.stdout, /PRIVATE KEY/);
  return result;
}

test('issuer command and separate verifier bind the expected repository and both commits', t => {
  const dir = workspace(t);
  const issued = run(dir, 'issue', dir);
  assert.equal(issued.status, 0);
  assert.match(issued.stdout, /"signature"/);
  writeFileSync(join(dir, 'receipt.json'), issued.stdout);
  const {repository, base, head} = fixture().policy.context;
  const args = ['verify','policy.json','receipt.json','public.pem',repository,base,head];
  const verified = run(dir, ...args);
  assert.equal(verified.status, 0);
  assert.equal(JSON.parse(verified.stdout).status, 'verified');
  for (const i of [1,2,3,4,5,6]) {
    const altered = [...args];
    altered[i] = 'unexpected';
    assert.equal(run(dir, ...altered).status, 1);
  }
  assert.equal(run(dir, ...args.slice(0,-1)).status, 1);
  assert.equal(run(dir, ...args.with(3, 'issuer.pem')).status, 1);
});

test('refuse writable or linked issuer inputs without disclosing their contents', t => {
  const dir = workspace(t);
  for (const name of ['', 'policy.json','results.json','responses.json','issuer.pem']) {
    const path = join(dir, name);
    chmodSync(path, name ? 0o660 : 0o770);
    const result = run(dir, 'issue', dir);
    assert.equal(result.status, 1, name);
    assert.equal(JSON.parse(result.stdout).status, 'blocked');
    chmodSync(path, name ? 0o600 : 0o700);
  }
  const link = join(dir, 'alias');
  symlinkSync(dir,link);
  assert.equal(run(dir, 'issue', link).status, 1);
  const policy = join(dir,'policy.json');
  writeFileSync(join(dir,'copy'), readFileSync(policy), {mode:0o600});
  rmSync(policy);
  symlinkSync(join(dir,'copy'),policy);
  assert.equal(run(dir,'issue',dir).status, 1);
});

test('independent verifier rechecks the observations even under a valid signature', () => {
  const {policy} = fixture();
  const record = read('record');
  record.runs[1].after.count = 0;
  const bytes = Buffer.from(JSON.stringify(['custom-skills/assurance/v1', policy, record]));
  const signature = sign(null, bytes, keys.privateKey).toString('base64url');
  const result = verifyReceipt(policy, {record, signature}, keys.publicKey);
  assert.equal(result.status, 'blocked');
  assert.match(result.reason, /passing test/);
});

test('GitHub adapter requires a PR event for the expected repository and main at the approved revisions', t => {
  const dir = workspace(t);
  const {repository, base, head} = fixture().policy.context;
  const receipt = run(dir, 'issue', dir);
  writeFileSync(join(dir,'receipt.json'), receipt.stdout);
  const event = {pull_request:{base:{repo:{full_name:repository},ref:'main',sha:base},head:{sha:head}}};
  const args = ['verify-pr','policy.json','receipt.json','public.pem','event.json',repository];
  writeFileSync(join(dir,'event.json'), JSON.stringify(event));
  assert.equal(run(dir, ...args).status, 0);
  assert.equal(run(dir, ...args.with(5,'other/repo')).status, 1);
  for (const edit of [
    pr => { pr.base.ref = 'other'; },
    pr => { pr.base.sha = 'e'.repeat(40); },
    pr => { pr.head.sha = 'e'.repeat(40); },
    pr => { delete pr.head; },
    pr => { delete pr.base.repo; },
  ]) {
    const changed = structuredClone(event);
    edit(changed.pull_request);
    writeFileSync(join(dir,'event.json'), JSON.stringify(changed));
    assert.equal(run(dir,...args).status, 1);
  }
});
