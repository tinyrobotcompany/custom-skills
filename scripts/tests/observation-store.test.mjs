import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {spawn,spawnSync} from 'node:child_process';
import {chmodSync,existsSync,linkSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,realpathSync,rmSync,statSync,symlinkSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';

const cli=fileURLToPath(new URL('../observation-store.mjs',import.meta.url));
const root=fileURLToPath(new URL('../../.artifacts/',import.meta.url));
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const head='b'.repeat(40);
const plan=JSON.parse(readFileSync(new URL('../../docs/examples/node-observer/plan.json',import.meta.url)));
const pin=hash(JSON.stringify(plan));

function setup(t) {
  mkdirSync(root,{recursive:true});
  const dir=mkdtempSync(join(realpathSync(root),'store-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const path=file=>join(dir,file);
  writeFileSync(path('plan.json'),JSON.stringify(plan),{mode:0o600});
  const {test,kind,rule,expected}=plan.cases[0];
  const row={test,kind,rule,expected,fixtures:'d'.repeat(64),beforeSource:'1'.repeat(64),
    before:{count:1,result:'failed',failure:expected}};
  const before={status:'observed',context:structuredClone(plan.context),runs:[row]};
  const results={context:{...plan.context,head},runs:[{...structuredClone(row),afterSource:'2'.repeat(64),
    after:{count:1,result:'passed',failure:null}}]};
  const run=(args,input,success=false)=>{
    const call=spawnSync(process.execPath,[cli,...args],{encoding:'utf8',input:JSON.stringify(input)});
    assert.match(call.stdout,/^\{/, 'expected a collector decision');
    assert.equal(call.status,success?0:1,call.stdout);
    const reply=JSON.parse(call.stdout);
    assert.equal(reply.status,success?'retained':'blocked');
    assert.ok(!call.stdout.includes(expected));
    return reply;
  };
  return {dir,path,run,before,results};
}

test('store retains a private baseline and final issuer input with independent digests',t=>{
  const {dir,path,run,before,results}=setup(t);
  const first=run(['before',dir,pin],before,true);
  assert.equal(first.binding,hash(JSON.stringify(['node-baseline-v1',pin,first.digest])));
  const last=run(['after',dir,pin,first.binding,head],results,true);
  for (const [file,record,ack] of [['before.json',before,first],['results.json',results,last]]) {
    assert.equal(statSync(path(file)).mode & 0o777,0o600);
    const bytes=readFileSync(path(file));
    assert.deepEqual(JSON.parse(bytes),record);
    assert.equal(ack.digest,hash(bytes));
  }
});

test('missing baseline, duplicate submissions and changed pins never overwrite evidence',t=>{
  const {dir,path,run,before,results}=setup(t);
  run(['after',dir,pin,'f'.repeat(64),head],results);
  run(['before',dir,'f'.repeat(64)],before);
  const {digest,binding}=run(['before',dir,pin],before,true);
  const finish=['after',dir,pin,binding,head];
  run(['before',dir,pin],before);
  run(finish.with(3,'e'.repeat(64)),results);
  run(finish.with(4,'a'.repeat(40)),results);
  run(finish.with(2,'f'.repeat(64)),results);
  assert.ok(!existsSync(path('results.json')));
  const saved=run(finish,results,true);
  run(finish,results);
  assert.equal(hash(readFileSync(path('results.json'))),saved.digest);
  assert.equal(hash(readFileSync(path('before.json'))),digest);
});

test('reject invalid or mismatched evidence before either publication',t=>{
  for (const phase of ['before','after']) {
    const {dir,path,run,before,results}=setup(t);
    const args=phase==='before'?['before',dir,pin]:['after',dir,pin,run(['before',dir,pin],before,true).binding,head];
    const record=phase==='before'?before:results;
    for (const edit of [
      r=>{r.extra=true;},r=>{r.context.task='other';},r=>{r.runs=[];},r=>r.runs.push(r.runs[0]),
      ...Object.keys(plan.context).map(k=>r=>{delete r.context[k];}),
      ...Object.keys(before.runs[0]).map(k=>r=>{delete r.runs[0][k];}),
      r=>{r.runs[0].before.count=0;},r=>{r.runs[0].before.result='passed';},
      r=>{r.runs[0].before.failure='unrelated';},r=>{r.runs[0].test='other';},
      r=>{r.runs[0].rule='other';},r=>{r.runs[0].kind='existing';},r=>{r.runs[0].fixtures='short';},
      r=>{r.runs[0].beforeSource='invalid';},r=>{r.runs[0].unexpected=true;},
      ...(phase==='before'?[r=>{r.status='blocked';}]:[
        r=>{r.runs[0].fixtures='e'.repeat(64);},r=>{r.runs[0].beforeSource='e'.repeat(64);},
        r=>{r.runs[0].after.count=0;},r=>{r.runs[0].after.failure='error';},
        r=>{r.runs[0].afterSource=r.runs[0].beforeSource;},r=>{r.runs[0].after.result='skipped';},
      ]),
    ]) {
      const bad=structuredClone(record);
      edit(bad);
      run(args,bad);
    }
    assert.ok(!existsSync(path(phase==='before'?'before.json':'results.json')));
    run(args,record,true);
  }
});

test('reject links and exposed permissions on each collector input', t=>{
  for (const name of ['', 'plan.json', 'before.json']) {
    const {dir,path,run,before,results}=setup(t);
    const previous=name==='before.json'?run(['before',dir,pin],before,true):null;
    const args=previous?['after',dir,pin,previous.binding,head]:['before',dir,pin];
    const record=previous?results:before;
    chmodSync(path(name),name?0o640:0o750);
    run(args,record);
    chmodSync(path(name),name?0o600:0o700);
    if (!name) {
      symlinkSync(dir,path('alias'));
      run(args.with(1,path('alias')),record);
      continue;
    }
    linkSync(path(name),path('other'));
    run(args,record);
    rmSync(path(name));
    symlinkSync(path('other'),path(name));
    run(args,record);
  }
});

test('two competing writers cannot publish two baselines or leave temporary files',async t=>{
  const {dir,path,before}=setup(t);
  const submit=record=>new Promise((resolve,reject)=>{
    const child=spawn(process.execPath,[cli,'before',dir,pin]);
    child.on('error',reject);
    child.on('close',resolve);
    child.stdin.end(JSON.stringify(record));
  });
  const alternate=structuredClone(before);
  alternate.runs[0].fixtures='f'.repeat(64);
  const codes=await Promise.all([submit(before),submit(alternate)]);
  assert.deepEqual([...codes].sort(),[0,1]);
  assert.deepEqual(JSON.parse(readFileSync(path('before.json'))),[before,alternate][codes.indexOf(0)]);
  assert.deepEqual(readdirSync(dir).sort(),['before.json','plan.json']);
});

test('an existing safeguard must pass twice with identical source bytes',t=>{
  const {dir,path,run,before,results}=setup(t);
  const existing=structuredClone(plan);
  existing.cases[0].kind='existing';
  const data=JSON.stringify(existing);
  writeFileSync(path('plan.json'),data);
  for (const row of [before.runs[0],results.runs[0]]) {
    row.kind='existing';
    row.before={count:1,result:'passed',failure:null};
  }
  const {binding}=run(['before',dir,hash(data)],before,true);
  const args=['after',dir,hash(data),binding,head];
  run(args,results);
  results.runs[0].afterSource=results.runs[0].beforeSource;
  run(args,results,true);
});

test('reject invalid plans and ambiguous JSON even when supplied with the corresponding digest',t=>{
  for (const raw of [
    JSON.stringify({...plan,cases:[]}),
    JSON.stringify(plan).replace('"cases":','"cases":[],"cases":'),
    JSON.stringify(plan).replace('"release.mjs"','"../release.mjs"'),
  ]) {
    const {dir,path,run,before}=setup(t);
    writeFileSync(path('plan.json'),raw);
    run(['before',dir,hash(raw)],before);
  }
  const {dir,before}=setup(t);
  const input=JSON.stringify(before).replace('"count":1','"count":0,"count":1');
  const result=spawnSync(process.execPath,[cli,'before',dir,pin],{input,encoding:'utf8'});
  assert.equal(result.status,1);
});

test('missing or replaced retained content blocks final publication',t=>{
  const {dir,path,run,before,results}=setup(t);
  const {binding}=run(['before',dir,pin],before,true);
  writeFileSync(path('before.json'),JSON.stringify({...before,runs:[]}));
  run(['after',dir,pin,binding,head],results);
  assert.ok(!existsSync(path('results.json')));
});

test('changing a plan path and repinning the plan cannot reuse a baseline acknowledgement',t=>{
  const {dir,path,run,before,results}=setup(t);
  const ack=run(['before',dir,pin],before,true);
  const changed=JSON.stringify(plan).replace('release.mjs','different.mjs');
  writeFileSync(path('plan.json'),changed);
  run(['after',dir,hash(changed),ack.binding,head],results);
});

test('reject oversized observations and malformed byte sequences without publishing',t=>{
  const {dir,path}=setup(t);
  for(const input of [Buffer.alloc(1024*1024+1,32),Buffer.from([0xff])]){
    const result=spawnSync(process.execPath,[cli,'before',dir,pin],{input,encoding:'utf8'});
    assert.equal(result.status,1);
    assert.equal(JSON.parse(result.stdout).status,'blocked');
  }
  assert.ok(!existsSync(path('before.json')));
});
