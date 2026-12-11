import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validateCase, strictSchema, judgeSchema, validateJudge} from '../skill-eval/cases.mjs';
import {assignment, decode, summarize, verdict, THRESHOLDS} from '../skill-eval/scoring.mjs';
import {readEvidence, validEvents} from '../skill-eval/events.mjs';
import {report, compare} from '../skill-eval/report.mjs';

const sample={task:'Return fixed code.',checklist:[{id:'P1',point:'Preserve behavior.',authority:'https://refactoring.com/',coveredBySkill:true}]};
const judgment={points:[{id:'P1',X:'met',Y:'partial',reason:'X preserves the boundary.'}],wrongOrHarmfulX:[],wrongOrHarmfulY:['Boundary changed'],overallX:5,overallY:3};
const event=(command,output='skill content',extra={})=>JSON.stringify({type:'item.completed',item:{type:'command_execution',command,aggregated_output:output,exit_code:0,status:'completed',...extra}})+'\n'+JSON.stringify({type:'turn.completed'});

test('case validation requires exact shape, unique IDs and independent authorities',()=>{
 assert.deepEqual(validateCase(sample),sample);
 for(const bad of [{...sample,extra:1},{...sample,task:''},{...sample,checklist:[]},{...sample,checklist:[sample.checklist[0],sample.checklist[0]]},{...sample,checklist:[{...sample.checklist[0],coveredBySkill:'yes'}]},{...sample,checklist:[{...sample.checklist[0],authority:'clean-code/SKILL.md'}]}]) assert.throws(()=>validateCase(bad));
 assert.throws(()=>validateCase(null));
});
test('strict schema closes and requires every nested object without mutating input',()=>{
 const input={type:'object',properties:{list:{type:'array',items:{type:'object',properties:{x:{type:'string'}}}}}};
 const result=strictSchema(input);
 assert.equal(input.additionalProperties,undefined);
 for(const obj of [result,result.properties.list.items]){assert.equal(obj.additionalProperties,false);assert.deepEqual(obj.required,Object.keys(obj.properties));}
 assert.equal(judgeSchema.properties.overallX.minimum,1);assert.equal(judgeSchema.properties.overallY.maximum,5);
});
test('judge validation rejects missing, duplicate, unknown points, extra properties and out of range scores',()=>{
 assert.deepEqual(validateJudge(judgment,sample),judgment);
 for(const bad of [{...judgment,overallX:6},{...judgment,overallX:1.5},{...judgment,points:[]},{...judgment,extra:true},{...judgment,points:[judgment.points[0],judgment.points[0]]},{...judgment,points:[{...judgment.points[0],X:'perfect'}]},{...judgment,points:[{...judgment.points[0],id:'P2'}]},{...judgment,wrongOrHarmfulX:[42]}])assert.throws(()=>validateJudge(bad,sample));
});
test('X/Y alternate; decoding keeps scores, harms and point identities paired',()=>{
 assert.deepEqual(assignment(1),{X:'skill',Y:'baseline'});assert.deepEqual(assignment(2),{X:'baseline',Y:'skill'});assert.deepEqual(assignment(3),assignment(1));assert.throws(()=>assignment(0));
 const first=decode(judgment,assignment(1),'case',1);const second=decode(judgment,assignment(2),'case',2);
 assert.equal(first.skillPoints,1);assert.equal(first.baselinePoints,.5);assert.equal(second.skillPoints,.5);assert.deepEqual(second.skillWrong,['Boundary changed']);assert.equal(first.skillOverall,5);
});
test('thresholds cover exact boundaries and require enough repetitions for clear',()=>{
 assert.equal(THRESHOLDS.clearDelta,1);
 for(const [delta,wins,n,want] of [[1,2,3,'clear'],[1,1,3,'marginal'],[1,1,1,'marginal'],[1,5,9,'marginal'],[1,6,9,'clear'],[.251,0,3,'marginal'],[.25,0,3,'none'],[-.25,0,3,'none'],[-.251,0,3,'negative'],[0,0,0,'not measured']])assert.equal(verdict(delta,wins,n),want);
});
test('read evidence requires a completed successful exact-file read with content, not narration or a failed attempt',()=>{
 const file='/tmp/root/clean-code/SKILL.md';
 assert.equal(readEvidence(event(`cat -- "${file}"`),file,'skill content'),true);
 assert.equal(readEvidence(event(`/bin/zsh -lc 'cat -- "${file}"'`),file,'skill content'),true);
 for(const raw of [event(`cat -- "${file}.old"`),event(`echo 'cat -- "${file}"'`),event(`cat -- "${file}"`,'',{exit_code:1}),event(`cat -- "${file}"`,'partial'),JSON.stringify({type:'item.completed',item:{type:'agent_message',text:`I read ${file}`}}),'not JSON']) assert.equal(readEvidence(raw,file,'skill content'),false);
 assert.equal(validEvents(event('ls')),true);assert.equal(validEvents(''),false);assert.equal(validEvents('{}'),false);assert.equal(validEvents(event('ls')+'\n'+JSON.stringify({type:'turn.failed'})),false);
});
test('reports count only valid pairs and show overall, per-point, per-case and before/after differences',()=>{
 const runs=[decode(judgment,assignment(1),'case',1),decode(judgment,assignment(2),'case',2)];
 const summary=summarize('clean-code',runs,[{caseId:'case',run:3,reason:'skill not read'}],['case']);
 assert.equal(summary.validRuns,2);assert.equal(summary.invalidRuns,1);assert.equal(summary.delta,0);assert.equal(summary.wins,1);assert.equal(summary.losses,1);assert.equal(summary.points[0].delta,0);
 const rendered=report(summary);for(const text of ['clean-code','Invalid runs: 1','P1','Overall','case','Wrong or harmful'])assert.ok(rendered.includes(text),text);
 const after={...summary,delta:1};assert.match(compare(summary,after),/Before.*After/s);assert.match(compare(summary,after),/\+1\.00/);
 assert.throws(()=>compare(summary,{...after,skill:'other'}));
 const empty=summarize('x',[],[{caseId:'case',run:1,reason:'failed'}],['case']);assert.equal(empty.verdict,'not measured');assert.match(report(empty),/not measured/);
});
test('baseline contamination catches installed aliases and reference reads, not only the requested root',async()=>{
 const {loadedSkill}=await import('../skill-eval/events.mjs');
 assert.equal(loadedSkill(event('cat /home/user/.codex/skills/clean-code/SKILL.md'),'clean-code'),true);
 assert.equal(loadedSkill(event('sed -n 1,80p /cache/engineering-delivery/skills/clean-code/references/testing.md'),'clean-code'),true);
 assert.equal(loadedSkill(event('cat /tmp/other/SKILL.md'),'clean-code'),false);
 assert.equal(loadedSkill(event('cat /home/user/.codex/skills/security-and-compliance:clean-code/SKILL.md'),'clean-code'),true);
});
test('read evidence rejects pipelines, extra operands and shell expansions',()=>{
 const file='/tmp/root/clean-code/SKILL.md';
 for(const command of [`cat -- "${file}" | tee /tmp/out`,`cat -- "${file}" /other/SKILL.md`,`cat -- "${file}"\nls`,`env cat -- "${file}"`,`cat -- "${file}" &`]) assert.equal(readEvidence(event(command),file,'skill content'),false,command);
});

test('reports identify the answer and judge engines and comparisons reject mixed engines',()=>{
 const summary={...summarize('demo',[decode(judgment,assignment(1),'case',1)],[],['case']),engine:'claude',judgeEngine:'codex'};
 assert.match(report(summary),/Claude answers; Codex judge/);
 assert.doesNotMatch(report(summary),/not.*evidence of Claude performance/);
 assert.throws(()=>compare(summary,{...summary,engine:'codex'}),/engine/i);
 assert.throws(()=>compare(summary,{...summary,judgeEngine:'claude'}),/engine/i);
});

test('baseline detection covers all namespaced plugin copies',async()=>{
 const {loadedSkill}=await import('../skill-eval/events.mjs');
 assert.equal(loadedSkill(event('cat /skills/engineering-delivery:clean-code/SKILL.md'),'clean-code'),true);
 assert.equal(loadedSkill(event('cat /skills/software-architecture:clean-code/references/tests.md'),'clean-code'),true);
});

test('blind judge does not treat absent execution logs as proof that source reads were fabricated',async()=>{
 const {judgePrompt}=await import('../skill-eval/prompts.mjs');
 assert.match(judgePrompt(sample,'answer X','answer Y'),/do not receive.*logs/i);
 assert.match(judgePrompt(sample,'answer X','answer Y'),/do not.*false solely/i);
});

test('before/after comparisons reject all changed runtime identity fields',()=>{
 const summary={...summarize('demo',[decode(judgment,assignment(1),'case',1)],[],['case']),engine:'claude',judgeEngine:'codex',model:'answer',judgeModel:'judge',effort:'medium',judgeEffort:'high',runtimeVersions:{claude:'1',codex:'2'}};
 for(const key of ['model','judgeModel','effort','judgeEffort','runtimeVersions']){
  assert.throws(()=>compare(summary,{...summary,[key]:key==='runtimeVersions'?{claude:'new',codex:'2'}:'changed'}),/identity|model|effort|version/i,key);
 }
});
