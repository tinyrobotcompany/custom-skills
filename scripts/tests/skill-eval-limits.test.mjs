import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {retryLater,usage,transientErrors,createBudget} from '../skill-eval/limits.mjs';
import {codexArgs} from '../skill-eval/runner.mjs';
import {runtime} from '../skill-eval/runtimes.mjs';

const lines=items=>items.map(JSON.stringify).join('\n');
const claudeQuota=lines([{type:'result',subtype:'success',is_error:true,api_error_status:429,result:"You've hit your 5-hour limit"}]);
const codexDone={type:'turn.completed',usage:{input_tokens:100,cached_input_tokens:40,output_tokens:7}};
const reconnect={type:'error',message:'Reconnecting... 1/5 (exceeded retry limit, last status: 429 Too Many Requests)'};
function scratch(t){
 mkdirSync('.artifacts',{recursive:true});const root=mkdtempSync(resolve('.artifacts/limits-test-'));
 t.after(()=>rmSync(root,{recursive:true,force:true}));return root;
}

test('a Claude 429 quota notice (its text is not an answer) or a timeout without an answer is retried later, not scored',()=>{
 assert.equal(retryLater('claude',{exitCode:1,answer:"You've hit your 5-hour limit",events:claudeQuota,stderr:''}),'quota');
 assert.equal(retryLater('claude',{exitCode:-1,answer:'',events:'',stderr:'Claude timeout'}),'timeout');
 assert.equal(retryLater('codex',{exitCode:-1,answer:'',events:'',stderr:'warn\nCodex timeout'}),'timeout');
 assert.equal(retryLater('codex',{exitCode:1,answer:'',events:lines([reconnect,{type:'turn.failed'}]),stderr:''}),'rate-limit');
});

test('a completed answer, or an ordinary failure, is never retried',()=>{
 assert.equal(retryLater('codex',{exitCode:0,answer:'Answer',events:lines([reconnect,codexDone]),stderr:''}),null);
 assert.equal(retryLater('codex',{exitCode:1,answer:'',events:lines([{type:'turn.failed'}]),stderr:'bad request'}),null);
 assert.equal(retryLater('claude',{exitCode:0,answer:'Answer',events:lines([{type:'result',subtype:'success',is_error:false,result:'Answer'}]),stderr:''}),null);
 assert.equal(retryLater('codex',{exitCode:-1,answer:'partial',events:'',stderr:'Codex timeout'}),null);
 assert.equal(retryLater('codex',{exitCode:0,answer:'',events:lines([reconnect,codexDone]),stderr:''}),null,'a completed turn with an empty answer is saved as invalid, not retried');
 assert.equal(retryLater('codex',{exitCode:-1,answer:'',events:lines([codexDone]),stderr:'Codex timeout'}),null,'a timeout after a completed turn is not retried');
 assert.equal(retryLater('claude',{exitCode:-1,answer:'',events:lines([{type:'result',subtype:'success',is_error:false,result:''}]),stderr:'Claude timeout'}),null,'a timeout after a Claude result is not retried');
 assert.equal(retryLater('claude',{exitCode:1,answer:'',events:lines([{type:'error',message:'429 rate limit'}]),stderr:''}),null,'rate-limit text alone retries Codex only; Claude quota uses its 429 result');
});

test('token usage is read from each runtime event stream',()=>{
 assert.deepEqual(usage('codex',lines([codexDone,codexDone])),{input:200,cachedInput:80,output:14});
 const claude=lines([{type:'result',subtype:'success',is_error:false,result:'A',usage:{input_tokens:5,cache_read_input_tokens:30,cache_creation_input_tokens:10,output_tokens:9}}]);
 assert.deepEqual(usage('claude',claude),{input:45,cachedInput:30,output:9});
 assert.equal(usage('codex','broken'),null,'missing usage is unknown, not zero');
 assert.equal(usage('claude',lines([{type:'result',subtype:'success',is_error:false,result:'A'}])),null);
});

test('transient reconnect and retry notices are counted and tolerated only when the answer completed',()=>{
 assert.equal(transientErrors('codex',lines([reconnect,codexDone])),1);
 assert.equal(transientErrors('claude',lines([{type:'system',subtype:'api_retry'},{type:'result'}])),1);
 assert.equal(runtime('codex').valid(lines([reconnect,codexDone]),'baseline'),true);
 assert.equal(runtime('codex').valid(lines([{type:'error',message:'stream broke'},codexDone]),'baseline'),false);
 assert.equal(runtime('codex').valid(lines([reconnect]),'baseline'),false);
});

test('Codex answers ignore the user config so personal MCP servers and plugins stay out',()=>{
 assert.ok(codexArgs({skill:'demo',cwd:'/empty'},'/out').includes('--ignore-user-config'));
 assert.equal(runtime('codex').isolated('WARN codex_mcp_startup: MCP server unavailable server_name="github"'),false);
 assert.equal(runtime('codex').isolated('ordinary diagnostic'),true);
});

test('the call budget counts reservations per engine across processes and refuses beyond the cap',t=>{
 const ledger=join(scratch(t),'ledger.jsonl');
 const budget=createBudget({ledger,maxCalls:2});
 budget.reserve('codex','baseline');budget.reserve('codex','skill');budget.reserve('claude','judge');
 assert.throws(()=>budget.reserve('codex','judge'),/budget exhausted for codex/i);
 assert.throws(()=>createBudget({ledger,maxCalls:2}).reserve('codex','skill'),/budget exhausted/i);
 assert.equal(readFileSync(ledger,'utf8').trim().split('\n').length,3);
 assert.deepEqual(createBudget({ledger,maxCalls:2}).used(),{codex:2,claude:1});
 writeFileSync(ledger,'not json\n');assert.throws(()=>createBudget({ledger,maxCalls:2}).reserve('codex','skill'),/ledger/i);
 assert.throws(()=>createBudget({ledger,maxCalls:0}),/positive/);
});

import {existsSync} from 'node:fs';
import {evaluate,parseArgs} from '../skill-eval/harness.mjs';
function fixture(t){
 const root=scratch(t);
 mkdirSync(join(root,'skills/demo'),{recursive:true});writeFileSync(join(root,'skills/demo/SKILL.md'),'# Demo');
 mkdirSync(join(root,'evals/demo'),{recursive:true});
 writeFileSync(join(root,'evals/demo/a.json'),JSON.stringify({task:'TASK',checklist:[{id:'P1',point:'Correct.',authority:'https://example.org/standard',coveredBySkill:true}]}));
 return {root,options:{skillsRoot:join(root,'skills'),casesRoot:join(root,'evals'),skill:'demo',runs:1,out:join(root,'out'),concurrency:1,instructions:[],runtimeVersions:{}}};
}
function fake(calls,{quota=0,stderr=''}={}){
 let left=quota;
 return async request=>{
  calls.push(request);
  if(request.condition!=='judge'&&left>0){left--;return {exitCode:-1,answer:'',events:lines([reconnect]),stderr:'Codex timeout'};}
  if(request.schema)return {exitCode:0,answer:JSON.stringify({points:[{id:'P1',X:'met',Y:'met',reason:'Both'}],wrongOrHarmfulX:[],wrongOrHarmfulY:[],overallX:5,overallY:5}),events:lines([codexDone]),stderr:''};
  const file=join(request.skillsRoot,request.skill,'SKILL.md');
  const read={type:'item.completed',item:{type:'command_execution',command:`cat -- ${JSON.stringify(file)}`,exit_code:0,status:'completed',aggregated_output:readFileSync(file,'utf8')}};
  return {exitCode:0,answer:'Answer',events:lines([...(request.condition==='skill'?[read]:[]),reconnect,codexDone]),stderr};
 };
}

test('a call to retry later is logged but never saved, so a later resume runs it again',async t=>{
 const {options}=fixture(t);const calls=[];
 await assert.rejects(evaluate(options,{runner:fake(calls,{quota:1})}),/retry later \(timeout\)/i);
 assert.equal(existsSync(join(options.out,'a/1/baseline.json')),false);
 assert.match(readFileSync(join(options.out,'a/1/baseline.attempts.jsonl'),'utf8'),/timeout/);
 assert.equal(existsSync(join(options.out,'.running')),false);
 const summary=await evaluate(options,{runner:fake(calls)});
 assert.equal(summary.validRuns,1);assert.equal(summary.invalidRuns,0);
});

test('summaries report mean tokens per role and recovered transient errors',async t=>{
 const {options}=fixture(t);
 const summary=await evaluate(options,{runner:fake([])});
 assert.deepEqual(summary.usage,{baseline:{input:100,cachedInput:40,output:7},skill:{input:100,cachedInput:40,output:7},judge:{input:100,cachedInput:40,output:7}});
 assert.equal(summary.transientErrors,2);
 assert.equal(JSON.parse(readFileSync(join(options.out,'manifest.json'))).protocol,4);
 assert.match(readFileSync(join(options.out,'report.md'),'utf8'),/Mean tokens/);
});

test('calls without usage data are excluded from token means and counted as missing',async t=>{
 const {options}=fixture(t);const base=fake([]);
 const summary=await evaluate(options,{runner:async request=>{const result=await base(request);if(request.condition==='baseline')result.events=result.events.replace(/,"usage":\{[^}]*\}/,'');return result;}});
 assert.equal(summary.usage.baseline,null);assert.deepEqual(summary.usage.skill,{input:100,cachedInput:40,output:7});
 assert.equal(summary.missingUsage,1);
 assert.match(readFileSync(join(options.out,'report.md'),'utf8'),/baseline —.*Calls without usage data: 1/);
});

test('the shared budget stops a run before the cap is passed and leaves the call unsaved',async t=>{
 const {root,options}=fixture(t);const calls=[];
 options.budget={ledger:join(root,'ledger.jsonl'),maxCalls:2};
 await assert.rejects(evaluate(options,{runner:fake(calls)}),/budget exhausted for codex/i);
 assert.equal(calls.length,2);assert.equal(existsSync(join(options.out,'a/1/judge.json')),false);
 const summary=await evaluate({...options,budget:{...options.budget,maxCalls:3}},{runner:fake(calls)});
 assert.equal(calls.length,3);assert.equal(summary.validRuns,1);
});

test('a Codex session that started personal MCP servers is invalid',async t=>{
 const {options}=fixture(t);
 const summary=await evaluate(options,{runner:fake([],{stderr:'WARN codex_mcp_startup: server_name="github"'})});
 assert.equal(summary.validRuns,0);assert.match(summary.invalid[0].reason,/isolation/);
});

test('the CLI accepts a budget only as a ledger with a positive cap',()=>{
 const base=['--skills-root','s','--skill','demo','--out','o'];
 assert.deepEqual(parseArgs([...base,'--max-calls','350','--ledger','l.jsonl']).budget,{ledger:'l.jsonl',maxCalls:350});
 assert.equal(parseArgs(base).budget,undefined);
 for(const extra of [['--max-calls','350'],['--ledger','l.jsonl'],['--max-calls','0','--ledger','l']])assert.throws(()=>parseArgs([...base,...extra]));
});
