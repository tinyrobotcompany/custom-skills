import { createHash, createPrivateKey, createPublicKey, sign, verify } from 'node:crypto';
import { isDeepStrictEqual } from 'node:util';
import { assess, fields, parse } from './assurance.mjs';
import { closeSync, constants, fstatSync, lstatSync, openSync, readFileSync, realpathSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const blocked = {status: 'blocked', reason: 'Untrusted receipt'};

function message(policy, record) {
  return Buffer.from(JSON.stringify(['custom-skills/assurance/v1', policy, record]));
}

function check(policy, record) {
  if (!fields(policy, ['context', 'tests', 'assignments'])) return blocked;
  const bytes = Buffer.from(JSON.stringify(record));
  const sha256 = createHash('sha256').update(bytes).digest('hex');
  return assess({...policy, sha256}, bytes);
}

export function issue(policy, results, responses, key) {
  if (key?.type !== 'private' || key.asymmetricKeyType !== 'ed25519'
      || !fields(results, ['context', 'runs']) || !fields(responses, ['context', 'reviews'])
      || !isDeepStrictEqual(policy?.context, results.context)
      || !isDeepStrictEqual(policy?.context, responses.context)) {
    throw new Error('Issuance refused: invalid identity or observation scope');
  }
  const record = {context: policy.context, runs: results.runs, reviews: responses.reviews};
  const decision = check(policy, record);
  if (decision.status !== 'verified') throw new Error('Issuance refused: ' + decision.reason);
  const signature = sign(null, message(policy, record), key).toString('base64url');
  return {record, signature};
}

export function verifyReceipt(policy, receipt, key) {
  if (key?.type !== 'public' || key.asymmetricKeyType !== 'ed25519'
      || !fields(receipt, ['record', 'signature']) || typeof receipt.signature !== 'string') return blocked;
  const signature = Buffer.from(receipt.signature, 'base64url');
  if (signature.length !== 64 || signature.toString('base64url') !== receipt.signature
      || !verify(null, message(policy, receipt.record), key, signature)) return blocked;
  const decision = check(policy, receipt.record);
  return decision.status === 'verified'
    ? {status: 'verified', reason: 'Signature and supplied policy checks passed'} : decision;
}

function privateToRunner(info) {
  return info.uid === process.geteuid() && (info.mode & 0o077) === 0;
}

function readPrivate(dir, name) {
  const fd = openSync(join(dir, name), constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = fstatSync(fd);
    if (!info.isFile() || info.nlink !== 1 || !privateToRunner(info)) throw new Error('Unsafe input');
    return readFileSync(fd);
  } finally {
    closeSync(fd);
  }
}

function issueFromDirectory(dir) {
  const info = lstatSync(dir);
  if (!info.isDirectory() || !privateToRunner(info) || realpathSync(dir) !== resolve(dir)) return blocked;
  const read = name => parse(readPrivate(dir, name));
  return issue(read('policy.json'), read('results.json'), read('responses.json'),
    createPrivateKey(readPrivate(dir, 'issuer.pem')));
}

function verifyFiles(policyFile, receiptFile, pinFile, repository, base, head) {
  const policy = parse(readFileSync(policyFile));
  const pin = readFileSync(pinFile, 'utf8');
  if (policy?.context?.repository !== repository || policy.context.base !== base
      || policy.context.head !== head || !pin.startsWith('-----BEGIN PUBLIC KEY-----')) return blocked;
  return verifyReceipt(policy, parse(readFileSync(receiptFile)), createPublicKey(pin));
}

function verifyPullRequest(policy, receipt, pin, eventFile, repository) {
  const pr = parse(readFileSync(eventFile))?.pull_request;
  if (pr?.base?.ref !== 'main' || pr.base.repo?.full_name !== repository || !pr.head?.sha) return blocked;
  return verifyFiles(policy, receipt, pin, repository, pr.base.sha, pr.head.sha);
}

function main(args) {
  try {
    if (args[0] === 'issue' && args.length === 2) return issueFromDirectory(args[1]);
    if (args[0] === 'verify' && args.length === 7) return verifyFiles(...args.slice(1));
    if (args[0] === 'verify-pr' && args.length === 6) return verifyPullRequest(...args.slice(1));
    return {status: 'blocked', reason: 'Invalid arguments for issue, verify or verify-pr'};
  } catch {
    return {status: 'blocked', reason: 'Cannot issue or verify evidence. Check permissions, keys and inputs.'};
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const result = main(process.argv.slice(2));
  console.log(JSON.stringify(result));
  process.exitCode = result.signature || result.status === 'verified' ? 0 : 1;
}
