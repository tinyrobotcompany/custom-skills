import {test} from 'node:test';
import assert from 'node:assert/strict';
import {EventEmitter} from 'node:events';
import {claudeArgs,claudeResult,claudeValid,claudeReadEvidence,claudeUsedTools,claudeLoadedSkill,runClaude} from '../skill-eval/claude.mjs';

const file='/source/demo/SKILL.md';
const content='# Demo\nUseful guidance.';
const complete={type:'result',subtype:'success',is_error:false,result:'Answer',modelUsage:{'claude-test':{inputTokens:10,outputTokens:20}}};
const lines=items=>items.map(JSON.stringify).join('\n');
const readEvents=(path=file,text='     1→# Demo\n     2→Useful guidance.',error=false)=>[
 {type:'assistant',message:{content:[{type:'tool_use',id:'read-1',name:'Read',input:{file_path:path}}]}},
 {type:'user',message:{content:[{type:'tool_result',tool_use_id:'read-1',is_error:error,content:text}]}},complete,
];

test('Claude arguments disable automatic skills and expose read-only tools without bypassing permissions',()=>{
 const args=claudeArgs({skill:'demo',skillsRoot:'/source',condition:'skill'});
 for(const flag of ['--print','--disable-slash-commands','--no-session-persistence','--strict-mcp-config','--no-chrome','--verbose'])assert.ok(args.includes(flag));
 assert.equal(args[args.indexOf('--tools')+1],'Read');
 assert.equal(args[args.indexOf('--permission-mode')+1],'dontAsk');
 assert.equal(args[args.indexOf('--output-format')+1],'stream-json');
 assert.equal(args.includes('--dangerously-skip-permissions'),false);
 assert.equal(args.includes('--bare'),false,'subscription authentication must remain available');
 const judge=claudeArgs({condition:'judge',skill:'demo',skillsRoot:'/source'});
 assert.equal(judge[judge.indexOf('--tools')+1],'');
 assert.equal(judge.includes('--allowedTools'),false);
});

test('Claude session isolation fails closed on absent or unexpected startup capabilities',async()=>{
 const {runtime}=await import('../skill-eval/runtimes.mjs');
 const init={type:'system',subtype:'init',tools:['Read'],skills:[],mcp_servers:[]};
 assert.equal(runtime('claude').valid(lines([init,complete]),'baseline'),true);
 for(const variant of [null,{...init,tools:['Read','Bash']},{...init,skills:['demo']},{...init,mcp_servers:[{name:'external'}]},{...init,tools:undefined}]){
  assert.equal(runtime('claude').valid(lines(variant?[variant,complete]:[complete]),'baseline'),false);
 }
 assert.equal(runtime('claude').valid(lines([init,complete]),'judge'),false);
 assert.equal(runtime('claude').valid(lines([{...init,tools:[]},complete]),'judge'),true);
 assert.equal(runtime('claude').valid(lines([{...init,tools:['StructuredOutput']},complete]),'judge'),true);
});

test('Claude completion requires a successful terminal result and rejects errors or malformed events',()=>{
 assert.equal(claudeValid(lines([complete])),true);
 for(const raw of ['', '{}', 'broken', lines([null,complete]),lines([{...complete,is_error:true}]),lines([{type:'error'},complete])])assert.equal(claudeValid(raw),false);
 assert.equal(claudeValid(lines([{type:'system',subtype:'api_retry',error:'429'},complete])),true,'a recovered retry before a successful result is tolerated');
 assert.equal(claudeValid(lines([{type:'assistant',subtype:'api_retry',error:'429'},complete])),false,'only the counted system retry shape is tolerated');
 assert.equal(claudeValid(lines([{type:'assistant',subtype:'api_retry'},complete])),false,'an uncounted retry shape fails closed even without an error field');
 assert.equal(claudeResult(lines([complete])).answer,'Answer');
 assert.deepEqual(claudeResult(lines([{...complete,structured_output:{points:[]}}])).answer,JSON.stringify({points:[]}));
 assert.equal(claudeResult('broken').answer,'');
});

test('Claude read evidence binds exact successful tool input to returned complete file contents',()=>{
 assert.equal(claudeReadEvidence(lines(readEvents()),file,content),true);
 assert.equal(claudeReadEvidence(lines(readEvents(file+'.old')),file,content),false);
 assert.equal(claudeReadEvidence(lines(readEvents(file,'# Demo')),file,content),false);
 assert.equal(claudeReadEvidence(lines(readEvents(file,content,true)),file,content),false);
 assert.equal(claudeReadEvidence(lines([complete]),file,content),false);
 const unpaired=readEvents();unpaired[1].message.content[0].tool_use_id='wrong';
 assert.equal(claudeReadEvidence(lines(unpaired),file,content),false);
});

test('Claude judge tool use and baseline skill access are detected independently',()=>{
 assert.equal(claudeUsedTools(lines(readEvents())),true);
 assert.equal(claudeUsedTools(lines([complete])),false);
 assert.equal(claudeLoadedSkill(lines(readEvents()),'demo'),true);
 assert.equal(claudeLoadedSkill(lines(readEvents('/plugins/engineering-delivery/skills/demo/SKILL.md')),'demo'),true);
 assert.equal(claudeLoadedSkill(lines(readEvents('/source/demolition/SKILL.md')),'demo'),false);
 assert.equal(claudeLoadedSkill(lines(readEvents('/source/demo/references/test.md')),'demo'),true);
});

test('Claude runner is injectable, returns raw events and handles process errors without a live call',async()=>{
 const spawnFake=(command,args,options)=>{
  assert.equal(command,'claude');assert.equal(options.cwd,'/empty');
  const child=new EventEmitter();child.stdout=new EventEmitter();child.stderr=new EventEmitter();child.stdin=new EventEmitter();
  child.stdin.end=prompt=>{assert.equal(prompt,'Task');queueMicrotask(()=>{child.stdout.emit('data',Buffer.from(lines([complete])));child.emit('close',0);});};
  return child;
 };
 const result=await runClaude({prompt:'Task',cwd:'/empty',skill:'demo',skillsRoot:'/source'},{spawnCommand:spawnFake});
 assert.equal(result.exitCode,0);assert.equal(result.answer,'Answer');assert.equal(result.events,lines([complete]));
 const failed=await runClaude({prompt:'Task',cwd:'/empty',skill:'demo',skillsRoot:'/source'},{spawnCommand:()=>{throw Error('missing CLI');}});
 assert.equal(failed.exitCode,-1);assert.match(failed.stderr,/missing CLI/);
});

test('Claude grants the evaluated skill directory only to the treatment condition',()=>{
 const base={skill:'demo',skillsRoot:'/source'};
 for(const condition of ['baseline','judge'])assert.equal(claudeArgs({...base,condition}).includes('--add-dir'),false);
 const treatment=claudeArgs({...base,condition:'skill'});
 assert.equal(treatment[treatment.indexOf('--add-dir')+1],'/source/demo');
});

test('Claude rejects prohibited actual tool calls despite a safe advertised inventory',async()=>{
 const {runtime}=await import('../skill-eval/runtimes.mjs');
 const init={type:'system',subtype:'init',tools:['Read'],skills:[],mcp_servers:[]};
 for(const condition of ['baseline','skill'])for(const name of ['Bash','Write','StructuredOutput']){
  const extra={type:'assistant',message:{content:[{type:'tool_use',id:'extra',name,input:{}}]}};
  assert.equal(runtime('claude').valid(lines([init,...readEvents().slice(0,-1),extra,complete]),condition),false);
 }
 const judgeInit={...init,tools:['StructuredOutput']};
 assert.equal(runtime('claude').valid(lines([judgeInit,...readEvents()]),'judge'),false);
 assert.equal(runtime('claude').valid(lines([init,...readEvents()]),'skill'),true);
});
