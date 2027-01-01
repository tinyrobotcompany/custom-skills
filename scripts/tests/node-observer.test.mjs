import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync, spawnSync} from 'node:child_process';
import {readFileSync, realpathSync, mkdirSync, mkdtempSync, writeFileSync, rmSync, symlinkSync, readdirSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const cli = fileURLToPath(new URL('../node-observer.mjs', import.meta.url));
const root = fileURLToPath(new URL('../../.artifacts/', import.meta.url));
const source = value => 'export const releases = ' + value + ';';
const name = 'refuse skip (v1.0)';
const tests = `import {test} from 'node:test';
import assert from 'node:assert/strict';
import {releases} from '../release.mjs';
test('${name}', () => { if (releases) assert.fail('skip accepted'); });
`;
const scenario = {
  test:name, rule:'approval', kind:'change', expected:'skip accepted',
  file:'spec/check.test.mjs', fixtures:['spec/data.json'], sources:['release.mjs'],
};

function fixture(t, testBody = tests) {
  mkdirSync(root, {recursive:true});
  const cwd = mkdtempSync(join(root,'observer-'));
  t.after(() => rmSync(cwd,{recursive:true,force:true}));
  const env = {HOME:cwd, TMPDIR:cwd, PATH:process.env.PATH, GIT_CONFIG_NOSYSTEM:'1'};
  const write = (file, body) => writeFileSync(join(cwd,file),body);
  const git = (...args) => execFileSync('git',args,{cwd,env,encoding:'utf8',stdio:'pipe'}).trim();
  const commit = (...parents) => git('-c','user.name=Fixture','-c','user.email=test@example.invalid',
    'commit-tree',git('write-tree'),...parents,'-m','test: snapshot');
  git('init','-q','-b','test/observer');
  mkdirSync(join(cwd,'spec'));
  write('release.mjs',source(true));
  write('guard.mjs','export const guard = true;');
  git('add','release.mjs','guard.mjs');
  const base = commit();
  git('update-ref','HEAD',base);
  write(scenario.file,testBody);
  write('spec/data.json','{}');
  git('add','spec');
  const context = {version:1,repository:'example/editor',task:'issue-17',base,spec:'c'.repeat(64),risk:'high',author:'codex'};
  const plan = {context, cases:[structuredClone(scenario)]};
  function run(phase, before, head) {
    write('plan.json',JSON.stringify(plan));
    const args = [cli,phase,'plan.json'];
    if (before) {
      write('before.json',JSON.stringify(before));
      args.push('before.json',head);
    }
    const result = spawnSync(process.execPath,args,{env,cwd,encoding:'utf8'});
    assert.match(result.stdout,/^\{/, 'observer must return a JSON decision');
    const data = JSON.parse(result.stdout);
    assert.equal(result.status, data.status === 'blocked' ? 1 : 0);
    return data;
  }
  function finish(body=source(false)) {
    write('release.mjs',body);
    git('add','release.mjs');
    return commit('-p',base);
  }
  return {cwd, plan, run, git, write, finish};
}

test('red from index and green from commit use identical tests and ignore working tree edits', t => {
  const {run,finish,write,plan} = fixture(t);
  write(scenario.file,'throw Error("unstaged");');
  const before = run('before');
  assert.equal(before.status,'observed',before.reason);
  const head = finish();
  write('release.mjs',source(true));
  const results = run('after',before,head);
  assert.deepEqual(results.context,{...plan.context,head});
  assert.deepEqual(Object.keys(results).sort(),['context','runs']);
  assert.equal(results.runs.length,1);
  const row=results.runs[0];
  assert.deepEqual(row.before,{count:1,result:'failed',failure:scenario.expected});
  assert.deepEqual(row.after,{count:1,result:'passed',failure:null});
  for (const key of ['test','rule','kind','expected']) assert.equal(row[key],scenario[key]);
  for (const key of ['beforeSource','afterSource','fixtures']) assert.match(row[key],/^[a-f0-9]{64}$/);
  assert.notEqual(row.beforeSource,row.afterSource);
});

test('existing protection and changed behaviour reconcile in a single ordered result', t => {
  const {run,finish,write,plan,git}=fixture(t);
  write('spec/guard.test.mjs',`import {test} from 'node:test';
import assert from 'node:assert/strict';
import {guard} from '../guard.mjs';
test('item guard',()=>assert.ok(guard));`);
  git('add','spec');
  plan.cases.push({...scenario,kind:'existing',test:'item guard',rule:'scope',expected:'shared schema',
    file:'spec/guard.test.mjs',sources:['guard.mjs']});
  const before=run('before');
  assert.equal(before.status,'observed',before.reason);
  const head=finish();
  git('restore','--staged','--source='+plan.context.base,'--','spec');
  const results=run('after',before,head);
  assert.deepEqual(results.runs.map(r=>r.test),[name,'item guard']);
  const guard=results.runs[1];
  assert.equal(guard.beforeSource,guard.afterSource);
  assert.deepEqual(guard.before,guard.after);
});

test('wrong assertion, errors, skipped, todo, zero and duplicate cases cannot count as red', t => {
  for (const body of [
    tests.replace('skip accepted','wrong reason'),
    tests.replace("assert.fail('skip accepted')","throw Error('skip accepted')"),
    tests.replace('test(', 'test.skip('), tests.replace('test(', 'test.todo('),
    tests.replace(name,'different'), '', tests + "\ntest('duplicate',()=>{});",
    tests.replace("assert.fail('skip accepted')", "console.log('not ok 1 - skip accepted')"),
  ]) {
    const {run}=fixture(t,body);
    assert.equal(run('before').status,'blocked',body);
  }
});

test('reject changed tests, fixtures, final failures, changed context and forged baseline', t => {
  const {run,finish,write,plan,git}=fixture(t);
  const before=run('before');
  const good=finish();
  assert.equal(run('after',{...before,runs:[]},good).status,'blocked');
  assert.equal(run('after',before,finish(source(true)+'\n')).status,'blocked');
  for(const file of [scenario.file,...scenario.fixtures]) {
    const old = file===scenario.file ? tests : '{}';
    write(file,old+'\n');
    git('add',file);
    assert.equal(run('after',before,finish()).status,'blocked');
    write(file,old);
    git('add',file);
  }
  plan.context.task='other';
  assert.equal(run('after',before,good).status,'blocked');
});

test('before requires unchanged staged production files and a complete working plan', t => {
  const {run,write,git,plan}=fixture(t);
  write('release.mjs',source(false));
  git('add','release.mjs');
  assert.equal(run('before').status,'blocked');
  git('restore','--staged','release.mjs');
  const original=structuredClone(plan);
  for (const patch of [{cases:[]},{cases:[scenario,scenario]},{context:{...plan.context,base:'HEAD'}},
    {context:{...plan.context,spec:'unknown'}},{context:{...plan.context,risk:'low'}},
    {cases:[{...scenario,kind:'other'}]},{cases:[{...scenario,rule:''}]},
    {cases:[{...scenario,expected:null}]},{extra:true}]) {
    Object.assign(plan,original,patch);
    assert.equal(run('before').status,'blocked',JSON.stringify(patch));
  }
});

test('reject unsafe or overlapping inputs and never reflect file contents in errors', t => {
  const {run,plan,write,git}=fixture(t);
  for (const field of ['file','fixtures','sources']) {
    for (const path of ['../other','/absolute','--help','spec/../release.mjs','spec/*','a\\b','.git/config']) {
      plan.cases[0]={...scenario,[field]:field==='file'?path:[path]};
      assert.equal(run('before').reason,'Invalid observation plan',field+': '+path);
    }
  }
  plan.cases[0]={...scenario,fixtures:scenario.sources};
  assert.equal(run('before').reason,'Invalid observation plan');
  plan.cases[0]=scenario;
  write(scenario.file,"throw new Error('confidential fixture text')");
  git('add',scenario.file);
  const result=run('before');
  assert.equal(result.status,'blocked');
  assert.ok(!JSON.stringify(result).includes('confidential fixture text'));
});

test('reporter rejects a non-assertion with a matching error code', async () => {
  const {default:report}=await import('../node-observer-reporter.mjs');
  const cause={name:'Error',code:'ERR_ASSERTION',message:'skip accepted'};
  const events=[{type:'test:stdout',data:{}},{type:'test:fail',data:{name,details:{error:{cause}}}}];
  events.push({type:'test:summary',data:{file:'test.mjs',counts:{tests:1,passed:0,failed:1}}});
  for await (const line of report(events)) assert.equal(JSON.parse(line)[0].assertion,null);
});

test('after refuses unrelated commits and altered plans before executing changed tests', t => {
  const {run,finish,git,write,cwd,plan}=fixture(t);
  const before=run('before');
  finish();
  const unrelated=git('-c','user.name=Fixture','-c','user.email=test@example.invalid',
    'commit-tree',git('write-tree'),'-m','test: unrelated snapshot');
  assert.equal(run('after',before,unrelated).status,'blocked');
  const body="import {writeFileSync} from 'node:fs'; writeFileSync("+JSON.stringify(join(cwd,'ran'))+",'ran');\n";
  write(scenario.file,body+tests);
  git('add',scenario.file);
  assert.equal(run('after',before,finish()).status,'blocked');
  assert.ok(!readdirSync(cwd).includes('ran'));
  assert.equal(run('after',before,plan.context.base).status,'blocked');
});

test('scratch and staged links cannot redirect observation', t => {
  const {run,cwd,git}=fixture(t);
  const scratch=join(cwd,'.artifacts');
  symlinkSync(join(cwd,'spec'),scratch);
  assert.equal(run('before').status,'blocked');
  rmSync(scratch);
  const file=join(cwd,'spec/data.json');
  rmSync(file);
  symlinkSync('../release.mjs',file);
  git('add','spec/data.json');
  assert.equal(run('before').status,'blocked');
});

test('file-level success without a test cannot count as a working safeguard', t => {
  const {plan,run}=fixture(t,'');
  plan.cases[0].kind='existing';
  plan.cases[0].test=scenario.file;
  assert.equal(run('before').status,'blocked');
});

test('collector retains real before and after outputs without changing their bytes',async t=>{
  const {createHash}=await import('node:crypto');
  const {plan,run,finish}=fixture(t);
  const store=fileURLToPath(new URL('../observation-store.mjs',import.meta.url));
  const dir=mkdtempSync(join(realpathSync(root),'private-job-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const policy=JSON.stringify(plan);
  writeFileSync(join(dir,'plan.json'),policy,{mode:0o600});
  const pin=createHash('sha256').update(policy).digest('hex');
  function collect(args,record,file) {
    const input=JSON.stringify(record)+'\n';
    const ack=execFileSync(process.execPath,[store,...args],{input,encoding:'utf8'});
    assert.equal(readFileSync(join(dir,file),'utf8'),input);
    return JSON.parse(ack);
  }
  const baseline=run('before');
  const {binding}=collect(['before',dir,pin],baseline,'before.json');
  const head=finish();
  const results=run('after',baseline,head);
  const final=collect(['after',dir,pin,binding,head],results,'results.json');
  assert.equal(final.status,'retained');
});
