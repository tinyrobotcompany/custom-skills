import {expectedLibraryCount,studyEntries} from './skill-eval-study-fixture.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,mkdirSync,writeFileSync,readFileSync,existsSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {EventEmitter} from 'node:events';
import {checkpoint, evaluate, parseArgs, runCli} from '../skill-eval/harness.mjs';
import {codexArgs, runCodex} from '../skill-eval/runner.mjs';

function fixture(t) {
 mkdirSync('.artifacts',{recursive:true});const root=mkdtempSync(resolve('.artifacts/eval-test-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));
 mkdirSync(join(root,'skills/demo'),{recursive:true});writeFileSync(join(root,'skills/demo/SKILL.md'),'# Demo\nRead references when needed.');
 mkdirSync(join(root,'evals/demo'),{recursive:true});writeFileSync(join(root,'evals/demo/a.json'),JSON.stringify({task:'TASK',checklist:[{id:'P1',point:'Correct.',authority:'https://example.org/standard',coveredBySkill:true}]}));
 return {root,options:{skillsRoot:join(root,'skills'),casesRoot:join(root,'evals'),skill:'demo',runs:3,out:join(root,'out'),concurrency:4,instructions:[]}};
}
const complete=JSON.stringify({type:'turn.completed'});
function fakeRunner(calls,{read=true,toolJudge=false,badJudge=false}={}) {
 return async request=>{
  calls.push(request);
  if(request.schema){
   const judgment={points:[{id:'P1',X:'met',Y:'missed',reason:'Correctness'}],wrongOrHarmfulX:[],wrongOrHarmfulY:[],overallX:5,overallY:1};
   return {exitCode:0,answer:JSON.stringify(badJudge?{}:judgment),events:(toolJudge?JSON.stringify({type:'item.completed',item:{type:'command_execution'}})+'\n':'')+complete,stderr:''};
  }
  const file=join(request.skillsRoot,request.skill,'SKILL.md');
  const event={type:'item.completed',item:{type:'command_execution',command:`cat -- ${JSON.stringify(file)}`,exit_code:0,status:'completed',aggregated_output:readFileSync(file,'utf8')}};
  return {exitCode:0,answer:'Concrete answer',events:(request.condition==='skill'&&read?JSON.stringify(event)+'\n':'')+complete,stderr:''};
 };
}
test('checkpoint writes once and skips even an invalid completed result',async t=>{
 const {root}=fixture(t);const file=join(root,'step.json');let calls=0;
 assert.deepEqual(await checkpoint(file,async()=>{calls++;return {valid:false};}),{valid:false});
 await checkpoint(file,async()=>{calls++;throw Error('must skip');});assert.equal(calls,1);
 writeFileSync(file,'broken');await assert.rejects(checkpoint(file,async()=>({})),/JSON/);
});
test('harness resumes all steps, keeps a separate key and never puts condition key in judge prompt',async t=>{
 const {options}=fixture(t);const calls=[];
 const result=await evaluate(options,{runner:fakeRunner(calls)});
 assert.equal(calls.length,9);assert.equal(result.validRuns,3);assert.equal(result.invalidRuns,0);
 const answerCalls=calls.filter(c=>!c.schema);assert.equal(answerCalls.filter(c=>c.prompt==='TASK').length,3);
 for(const c of calls){assert.ok(c.cwd.startsWith(options.out));assert.ok(existsSync(c.cwd));}
 for(const c of calls.filter(c=>c.schema)){assert.equal(JSON.parse(c.prompt.slice(c.prompt.indexOf('{'))).checklist[0].authority,'https://example.org/standard');assert.ok(!c.prompt.includes('coveredBySkill'));assert.ok(!c.prompt.includes('baseline'));assert.ok(!c.prompt.includes('key.json'));}
 assert.ok(existsSync(join(options.out,'a/1/key.json')));assert.ok(existsSync(join(options.out,'report.md')));
 await evaluate(options,{runner:async()=>{throw Error('resume called runner');}});
 assert.equal(calls.length,9);
 writeFileSync(join(options.skillsRoot,'demo/SKILL.md'),'changed');await assert.rejects(evaluate(options,{runner:fakeRunner([])}),/changed|mismatch/i);
});
test('invalid skill reads never go to judge or enter averages; saved failed steps do not run again',async t=>{
 const {options}=fixture(t);const calls=[];
 const result=await evaluate(options,{runner:fakeRunner(calls,{read:false})});
 assert.equal(calls.length,6);assert.equal(result.invalidRuns,3);assert.equal(result.validRuns,0);assert.equal(result.verdict,'not measured');
 await evaluate(options,{runner:async()=>{throw Error('must skip invalid runs');}});
});
test('bad judge schema, tool-assisted judge and failed answer are excluded',async t=>{
 for(const kind of ['schema','tools','answer']){
  const {options}=fixture(t);options.runs=1;
  const runner=kind==='answer'?async()=>({exitCode:1,answer:'',events:'',stderr:'failed'}):fakeRunner([],{toolJudge:kind==='tools',badJudge:kind==='schema'});
  const result=await evaluate(options,{runner});assert.equal(result.invalidRuns,1);assert.equal(result.validRuns,0);
 }
});
test('concurrency bounds simultaneous child calls, defaults and CLI parsing reject unsafe inputs',async t=>{
 const {options}=fixture(t);let active=0,peak=0;const fake=fakeRunner([]);
 await evaluate({...options,concurrency:2},{runner:async request=>{active++;peak=Math.max(peak,active);await new Promise(r=>setImmediate(r));const result=await fake(request);active--;return result;}});
 assert.equal(peak,2);
 const args=['--skills-root','source','--skill','demo','--runs','3','--out','result'];assert.equal(parseArgs(args).concurrency,4);
 assert.deepEqual(parseArgs(['--compare','a','b']).compare,['a','b']);
 for(const a of [[],['--oops'],[...args,'--runs','0'],[...args,'--concurrency','0'],[...args,'--skill','../bad'],['--compare','a'],[...args,'--runs','2.5']])assert.throws(()=>parseArgs(a));
 const messages=[];await runCli(['--compare',options.out,options.out],{write:s=>messages.push(s)});assert.match(messages.join(''),/Before/);
});
test('real runner adapter constructs sandboxed JSON arguments and handles process outcomes with a fake child',async t=>{
 const {root}=fixture(t);const request={prompt:'TASK',cwd:root,skill:'demo',directory:root,schema:join(root,'schema.json')};
 const args=codexArgs(request,join(root,'answer.tmp'));
 for(const a of ['exec','--ephemeral','--skip-git-repo-check','read-only','--json','--output-schema'])assert.ok(args.includes(a));
 assert.ok(args.some(a=>a.includes('name="demo",enabled=false')&&a.includes('security-and-compliance:demo')));
 const spawnFake=(cmd,args)=>{
  assert.equal(cmd,'codex');const child=new EventEmitter();child.stdout=new EventEmitter();child.stderr=new EventEmitter();
  child.stdin={on:()=>{},end:prompt=>{assert.equal(prompt,'TASK');queueMicrotask(()=>{writeFileSync(args[args.indexOf('-o')+1],'answer');child.stdout.emit('data',Buffer.from(complete));child.stderr.emit('data',Buffer.from('diagnostic'));child.emit('close',0);});}};
  return child;
 };
 const result=await runCodex(request,{spawnCommand:spawnFake});assert.equal(result.answer,'answer');assert.equal(result.events,complete);assert.equal(result.stderr,'diagnostic');
 const failure=await runCodex(request,{spawnCommand:()=>{const child=new EventEmitter();child.stdout=new EventEmitter();child.stderr=new EventEmitter();child.stdin={on:()=>{},end:()=>queueMicrotask(()=>child.emit('error',Error('missing executable')))};return child;}});
 assert.notEqual(failure.exitCode,0);assert.match(failure.stderr,/missing executable/);
});
test('offline validation CLI works without invoking Codex and cached judges cannot survive changed answers',async t=>{
 const messages=[];await runCli(['--validate'],{write:s=>messages.push(s),runner:()=>{throw Error('offline only');}});assert.equal(messages.join(''),`Validated ${expectedLibraryCount()} cases (offline).`);
 const {options}=fixture(t);options.runs=1;await evaluate(options,{runner:fakeRunner([])});
 const path=join(options.out,'a/1/baseline.json');const saved=JSON.parse(readFileSync(path,'utf8'));saved.answer='Different answer';writeFileSync(path,JSON.stringify(saved));
 await assert.rejects(evaluate(options,{runner:fakeRunner([])}),/changed|mismatch/i);
});
test('event parser does not accept a path prefix as an exact read',async()=>{
 const {readEvidence}=await import('../skill-eval/events.mjs');
 const events=JSON.stringify({type:'item.completed',item:{type:'command_execution',command:'cat -- /tmp/skill/SKILL.md.old',exit_code:0,status:'completed',aggregated_output:'content'}})+'\n'+complete;
 assert.equal(readEvidence(events,'/tmp/skill/SKILL.md','content'),false);
});
test('both conditions share an explicit-load-only isolation policy in addition to disabled installed names',()=>{
 const request={skill:'demo',cwd:'/empty'};
 const args=codexArgs(request,'/output');
 assert.ok(args.some(a=>a.startsWith('developer_instructions=')&&a.includes('explicitly requests')&&a.includes('global')));
});
test('baseline alias reads invalidate the pair before judging',async t=>{
 const {options}=fixture(t);options.runs=1;const calls=[];const fake=fakeRunner(calls);
 const summary=await evaluate(options,{runner:async request=>{const result=await fake(request);if(request.condition==='baseline')result.events=JSON.stringify({type:'item.completed',item:{type:'command_execution',exit_code:0,command:'cat /home/test/.codex/skills/security-and-compliance:demo/SKILL.md'}})+'\n'+complete;return result;}});
 assert.equal(summary.invalidRuns,1);assert.equal(calls.length,2);assert.match(summary.invalid[0].reason,/Baseline/);
});
test('changing a reference during measurement refuses a final mixed-source report',async t=>{
 const {options}=fixture(t);options.runs=1;const fake=fakeRunner([]);
 await assert.rejects(evaluate(options,{runner:async request=>{const result=await fake(request);writeFileSync(join(options.skillsRoot,'demo/new-reference.md'),'changed');return result;}}),/changed during/);
 assert.equal(existsSync(join(options.out,'summary.json')),false);
});
test('cached schema edits and simultaneous output writers fail closed',async t=>{
 const {options}=fixture(t);options.runs=1;await evaluate(options,{runner:fakeRunner([])});
 writeFileSync(join(options.out,'judge-schema.json'),'{}');
 await assert.rejects(evaluate(options,{runner:fakeRunner([])}),/schema/i);
 mkdirSync(join(options.out,'.running'));await assert.rejects(evaluate(options,{runner:fakeRunner([])}),/EEXIST/);
});
test('CLI live path remains injectable and refuses CI execution',async t=>{
 const {options}=fixture(t);const messages=[];
 const args=['--skills-root',options.skillsRoot,'--skill','branch-discipline','--runs','1','--out',options.out];
 mkdirSync(join(options.skillsRoot,'branch-discipline'));writeFileSync(join(options.skillsRoot,'branch-discipline/SKILL.md'),'fixture');
 const prior=process.env.CI;
 try {
  process.env.CI='true';await assert.rejects(runCli(args,{runner:fakeRunner([])}),/forbidden/);
  delete process.env.CI;
  await runCli(args,{runner:async()=>({exitCode:1,answer:'',events:'',stderr:'fixture failure'}),write:s=>messages.push(s)});
  assert.ok(messages.join('').includes(`Invalid runs: ${1+(studyEntries().find(entry=>entry.skill==='branch-discipline')?.cases.length??0)}.`));
 } finally {if(prior===undefined)delete process.env.CI;else process.env.CI=prior;}
});
test('an integrity error waits for already-started workers before releasing the output lock',async t=>{
 const {options}=fixture(t);options.runs=2;
 const fake=fakeRunner([]);let active=0;
 mkdirSync(join(options.out,'a/1'),{recursive:true});writeFileSync(join(options.out,'a/1/key.json'),JSON.stringify({X:'wrong',Y:'wrong'}));
 await assert.rejects(evaluate(options,{runner:async request=>{
  if(request.condition!=='judge')return fake(request);
  active++;await new Promise(r=>setImmediate(r));const result=await fake(request);active--;return result;
 }}),/key mismatch/);
 assert.equal(active,0,'must not leave workers writing after output unlock');
});
