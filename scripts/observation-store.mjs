import {createHash,randomUUID} from 'node:crypto';
import {closeSync,constants,fstatSync,fsyncSync,linkSync,lstatSync,openSync,readSync,realpathSync,unlinkSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';
import {commit,fields,validPlan} from './observation-plan.mjs';

const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const bind = (pin,rawDigest) => hash(JSON.stringify(['node-baseline-v1',pin,rawDigest]));
const digest = value => typeof value === 'string' && /^[a-f0-9]{64}$/.test(value);
const pass = {count:1,result:'passed',failure:null};
const privateToCollector = info => info.uid === process.geteuid() && (info.mode & 0o077) === 0;
const maxBytes = 1024 * 1024;

class Refusal extends Error {}
function check(condition,reason) {
  if (!condition) throw new Refusal(reason);
}

function boundedRead(fd) {
  const data = Buffer.alloc(maxBytes+1);
  let length = 0;
  while (length <= maxBytes) {
    const n = readSync(fd,data,length,data.length-length,null);
    if (!n) return data.subarray(0,length);
    length += n;
  }
  throw new Refusal('Evidence exceeds 1 MiB');
}

function parse(bytes) {
  const raw = new TextDecoder('utf-8',{fatal:true}).decode(bytes);
  const object = JSON.parse(raw);
  // Duplicate member names collapse during JSON parsing, including escaped aliases.
  const members = json => json.replace(/"(?:[^"\\]|\\.)*"/g,'').split(':').length;
  check(members(raw) === members(JSON.stringify(object)),'Ambiguous input');
  return object;
}

function readPinned(dir,name,pin,fingerprint=hash) {
  const fd = openSync(join(dir,name),constants.O_RDONLY | constants.O_NOFOLLOW | constants.O_NONBLOCK);
  try {
    const info = fstatSync(fd);
    check(info.isFile() && info.nlink===1 && privateToCollector(info),'Unsafe collector input');
    const bytes = boundedRead(fd);
    check(fingerprint(bytes)===pin,'Pinned digest mismatch');
    return parse(bytes);
  } finally {
    closeSync(fd);
  }
}

// Publish a fully written file without replacing another collector's earlier result.
function retain(dir,name,bytes) {
  const temp = join(dir,randomUUID()+'.tmp');
  const fd = openSync(temp,'wx',0o600);
  try {
    try {
      writeFileSync(fd,bytes);
      fsyncSync(fd);
    } finally {
      closeSync(fd);
    }
    linkSync(temp,join(dir,name));
  } finally {
    unlinkSync(temp);
  }
  return {status:'retained',digest:hash(bytes)};
}

function checkBaseline(plan,baseline) {
  check(fields(baseline,['status','context','runs']) && baseline.status==='observed'
    && isDeepStrictEqual(baseline.context,plan.context) && Array.isArray(baseline.runs)
    && baseline.runs.length===plan.cases.length,'Baseline scope mismatch');
  for (const [i,row] of baseline.runs.entries()) {
    const {test,kind,rule,expected} = plan.cases[i];
    const before = kind==='existing' ? pass : {count:1,result:'failed',failure:expected};
    check(digest(row?.fixtures) && digest(row?.beforeSource) && isDeepStrictEqual(row,
      {test,kind,rule,expected,before,fixtures:row.fixtures,beforeSource:row.beforeSource}),
      `Unexpected baseline at index ${i}`);
  }
}

function checkResults(plan,baseline,head,results) {
  check(commit(head) && head!==plan.context.base && fields(results,['context','runs'])
    && isDeepStrictEqual(results.context,{...plan.context,head}) && Array.isArray(results.runs)
    && results.runs.length===baseline.runs.length,'Final scope mismatch');
  for (const [i,row] of results.runs.entries()) {
    const saved = baseline.runs[i];
    const afterSource = row?.afterSource;
    check(digest(afterSource) && (saved.kind==='existing')===(saved.beforeSource===afterSource)
      && isDeepStrictEqual(row,{...saved,afterSource,after:pass}),`Unexpected final run at index ${i}`);
  }
}

function collect([phase,dir,pin,baselinePin,head,...extra]) {
  check(!extra.length && digest(pin) && ((phase==='before' && baselinePin===undefined)
    || (phase==='after' && digest(baselinePin) && commit(head))),'Expected before DIR PLAN_SHA or after DIR PLAN_SHA BASELINE_BINDING HEAD');
  const info = lstatSync(dir);
  check(info.isDirectory() && privateToCollector(info) && realpathSync(dir)===resolve(dir),'Unsafe collector directory');
  const plan = readPinned(dir,'plan.json',pin);
  check(validPlan(plan),'Invalid observation plan');
  const bytes = boundedRead(0);
  const input = parse(bytes);
  if (phase==='before') {
    checkBaseline(plan,input);
    const ack = retain(dir,'before.json',bytes);
    return {...ack,binding:bind(pin,ack.digest)};
  }
  const baseline = readPinned(dir,'before.json',baselinePin,bytes=>bind(pin,hash(bytes)));
  checkBaseline(plan,baseline);
  checkResults(plan,baseline,head,input);
  return retain(dir,'results.json',bytes);
}

try {
  console.log(JSON.stringify(collect(process.argv.slice(2))));
} catch (error) {
  const reason = error instanceof Refusal ? error.message : 'Check input, permissions and existing records';
  console.log(JSON.stringify({status:'blocked',reason}));
  process.exitCode = 1;
}
