import {mkdirSync,readFileSync,existsSync,rmSync,readdirSync,realpathSync,appendFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {homedir} from 'node:os';
import {fileURLToPath} from 'node:url';
import {NAME,loadCases,validateLibrary,judgeSchema,validateJudge} from './cases.mjs';
import {assignment,decode,summarize} from './scoring.mjs';
import {report,compare} from './report.mjs';
import {ISOLATION_POLICY} from './runner.mjs';
import {runtime,runAgent,inspectRuntime} from './runtimes.mjs';
import {skillPrompt,judgePrompt} from './prompts.mjs';
import {hash,readJson,writeAtomic,checkpoint,skillDigest} from './store.mjs';
import {retryLater,usage as usageOf,transientErrors,createBudget} from './limits.mjs';
export {checkpoint} from './store.mjs';
const CASES_ROOT=fileURLToPath(new URL('../../evals',import.meta.url));
const PROTOCOL=4;

export function parseArgs(args) {
  if(args.length===1 && args[0]==='--validate')return {validate:true};
  if (args[0]==='--compare') {
    if(args.length!==3)throw Error('--compare requires exactly two result folders');
    return {compare:args.slice(1)};
  }
  const options={runs:3,concurrency:4,engine:'codex',judgeEngine:'codex'};
  const names={'--skills-root':'skillsRoot','--skill':'skill','--runs':'runs','--out':'out','--concurrency':'concurrency','--engine':'engine','--judge-engine':'judgeEngine','--model':'model','--judge-model':'judgeModel','--case-prefix':'casePrefix','--effort':'effort','--judge-effort':'judgeEffort','--max-calls':'maxCalls','--ledger':'ledger'};
  for(let i=0;i<args.length;i+=2){
    if(!names[args[i]] || !args[i+1] || args[i+1].startsWith('--'))throw Error('Unknown option or missing value: '+args[i]);
    options[names[args[i]]]=args[i+1];
  }
  for(const name of ['runs','concurrency']){
    options[name]=Number(options[name]);
    if(!Number.isSafeInteger(options[name]) || options[name]<1)throw Error(name+' must be a positive integer');
  }
  if(options.maxCalls!==undefined || options.ledger!==undefined){
    const maxCalls=Number(options.maxCalls);
    if(!options.ledger || !Number.isSafeInteger(maxCalls) || maxCalls<1)throw Error('--max-calls needs a positive integer and --ledger');
    options.budget={ledger:options.ledger,maxCalls};delete options.maxCalls;delete options.ledger;
  }
  if(!options.skillsRoot || !options.out || !NAME.test(options.skill ?? ''))throw Error('--skills-root, --skill and --out are required');
  runtime(options.engine);runtime(options.judgeEngine);
  return options;
}
async function pool(jobs, concurrency) {
  let next=0, failure;
  await Promise.all(Array.from({length:Math.min(concurrency,jobs.length)},async()=>{
    while(!failure && next<jobs.length){
      try { await jobs[next++](); }
      catch(error){ failure=error; }
    }
  }));
  // Keep the output lock until every in-flight child has finished, even on a cache error.
  if(failure)throw failure;
}
function invalidAnswer(result,engine,condition) {
  return result.exitCode!==0 || !result.answer?.trim() || !runtime(engine).valid(result.events,condition) || !runtime(engine).isolated(result.stderr);
}
async function recordedRun(file,request,runner,log,budget) {
  const requestHash=hash(JSON.stringify({engine:request.engine,model:request.model??null,effort:request.effort??null,prompt:request.prompt,schema:request.schema?judgeSchema:null}));
  const saved=await checkpoint(file,async()=>{
    budget?.reserve(request.engine,request.condition);
    log(`Starting ${request.condition}`);
    let result;
    try { result=await runner(request); }
    catch(error){ result={exitCode:-1,answer:'',events:'',stderr:error.message}; }
    log(`Finished ${request.condition} (exit ${result.exitCode})`);
    const later=retryLater(request.engine,result);
    if(later){
      // Nothing scoreable was produced: keep the evidence, save no checkpoint, and let a later resume run it again.
      appendFileSync(file.replace(/\.json$/,'.attempts.jsonl'),JSON.stringify({at:new Date().toISOString(),reason:later,exitCode:result.exitCode,stderr:result.stderr,events:result.events})+'\n');
      throw Error(`Retry later (${later}): ${file}`);
    }
    return {...result,requestHash,prompt:request.prompt,usage:usageOf(request.engine,result.events)};
  });
  if(saved.requestHash!==requestHash)throw Error('Run input changed: checkpoint mismatch; choose a fresh --out');
  return saved;
}
function costs(pairs,options) {
  const mean=records=>{
    const saved=records.filter(r=>r?.usage);
    if(!saved.length)return null;
    return Object.fromEntries(['input','cachedInput','output'].map(k=>[k,saved.reduce((sum,r)=>sum+r.usage[k],0)/saved.length]));
  };
  const engineOf=role=>role==='judge'?options.judgeEngine:options.engine;
  const roles=['baseline','skill','judge'];
  return {usage:Object.fromEntries(roles.map(role=>[role,mean(pairs.map(p=>p[role]))])),
    missingUsage:roles.reduce((sum,role)=>sum+pairs.filter(p=>p[role]&&!p[role].usage).length,0),
    transientErrors:roles.reduce((sum,role)=>sum+pairs.reduce((n,p)=>n+(p[role]?transientErrors(engineOf(role),p[role].events):0),0),0)};
}
export async function evaluate(input,{runner=runAgent,log=()=>{}}={}) {
  const options={casesRoot:CASES_ROOT,concurrency:4,engine:'codex',judgeEngine:'codex',...input};
  runtime(options.engine);runtime(options.judgeEngine);
  if(!NAME.test(options.skill) || !Number.isSafeInteger(options.runs) || options.runs<1 || !Number.isSafeInteger(options.concurrency) || options.concurrency<1)throw Error('Invalid evaluation options');
  const out=resolve(options.out), skillsRoot=realpathSync(options.skillsRoot);
  const skillDirectory=join(skillsRoot,options.skill), skillFile=join(skillDirectory,'SKILL.md');
  const content=readFileSync(skillFile,'utf8');
  const cases=loadCases(options.casesRoot,options.skill).filter(c=>c.id.startsWith(options.casePrefix??''));
  if(!cases.length)throw Error('No cases match the requested skill and prefix');
  const instructionFiles=options.instructions ?? [join(homedir(),'.codex/AGENTS.md'),join(homedir(),'.claude/CLAUDE.md')];
  const runtimeVersions=options.runtimeVersions??(runner===runAgent?Object.fromEntries([...new Set([options.engine,options.judgeEngine])].map(engine=>[engine,inspectRuntime(engine)])):{});
  const manifest={protocol:PROTOCOL,engine:options.engine,judgeEngine:options.judgeEngine,model:options.model??null,judgeModel:options.judgeModel??null,effort:options.effort??null,judgeEffort:options.judgeEffort??null,runtimeVersions,isolationPolicy:ISOLATION_POLICY,skillsRoot,skill:options.skill,runs:options.runs,
    skillHash:skillDigest(skillDirectory),caseHash:hash(JSON.stringify(cases)),cases,
    instructions:instructionFiles.map(file=>({file,hash:existsSync(file)?hash(readFileSync(file)):null}))};
  mkdirSync(out,{recursive:true});
  if(readdirSync(out).length&&!existsSync(join(out,'manifest.json')))throw Error('Nonempty output folder has no manifest; choose a fresh --out');
  const budget=options.budget&&createBudget(options.budget);
  const lock=join(out,'.running');
  mkdirSync(lock); // An existing lock refuses concurrent writers; never steal a possibly live run.
  try {
    const saved=await checkpoint(join(out,'manifest.json'),async()=>manifest);
    if(JSON.stringify(saved)!==JSON.stringify(manifest))throw Error('Inputs changed: output manifest mismatch; choose a fresh --out');
    const schema=join(out,'judge-schema.json');
    const savedSchema=await checkpoint(schema,async()=>judgeSchema);
    if(JSON.stringify(savedSchema)!==JSON.stringify(judgeSchema))throw Error('Judge schema mismatch; use a fresh --out');
    const pairs=[];
    for(const testCase of cases)for(let run=1;run<=options.runs;run++){
      const directory=join(out,testCase.id,String(run));mkdirSync(directory,{recursive:true});
      pairs.push({testCase,run,directory});
    }
    const answerJobs=pairs.flatMap(pair=>['baseline','skill'].map(condition=>async()=>{
      const cwd=join(pair.directory,'empty-'+condition);mkdirSync(cwd,{recursive:true});
      if(readdirSync(cwd).length)throw Error('Evaluation working folder must be empty: '+cwd);
      pair[condition]=await recordedRun(join(pair.directory,condition+'.json'),{
        directory:pair.directory,cwd,skill:options.skill,skillsRoot,condition,engine:options.engine,model:options.model,effort:options.effort,
        prompt:condition==='baseline'?pair.testCase.task:skillPrompt(pair.testCase.task,skillFile,options.engine),
      },runner,log,budget);
    }));
    await pool(answerJobs,options.concurrency);
    const runs=[],invalid=[];
    await pool(pairs.map(pair=>async()=>{
      const {testCase,run,directory}=pair;
      let reason;
      if(invalidAnswer(pair.baseline,options.engine,'baseline')||invalidAnswer(pair.skill,options.engine,'skill'))reason='Answer failed, incomplete events or invalid session isolation';
      else if(!runtime(options.engine).read(pair.skill.events,skillFile,content))reason='Requested SKILL.md read not evidenced';
      else if(runtime(options.engine).loadedSkill(pair.baseline.events,options.skill))reason='Baseline accessed the evaluated skill or an installed alias';
      if(!reason){
        const key=await checkpoint(join(directory,'key.json'),async()=>assignment(run));
        if(JSON.stringify(key)!==JSON.stringify(assignment(run)))throw Error('Blinding key mismatch');
        const cwd=join(directory,'empty-judge');mkdirSync(cwd,{recursive:true});
        if(readdirSync(cwd).length)throw Error('Judge folder must be empty');
        const result=await recordedRun(join(directory,'judge.json'),{directory,cwd,skill:options.skill,skillsRoot,condition:'judge',schema,engine:options.judgeEngine,model:options.judgeModel,effort:options.judgeEffort,
          prompt:judgePrompt(testCase,pair[key.X].answer,pair[key.Y].answer)},runner,log,budget);
        pair.judge=result;
        try {
          if(invalidAnswer(result,options.judgeEngine,'judge')||runtime(options.judgeEngine).usedTools(result.events))throw Error('Judge failed, used tools or had invalid session isolation');
          runs.push(decode(validateJudge(JSON.parse(result.answer),testCase),key,testCase.id,run));
        }catch(error){reason=error.message;}
      }
      if(reason)invalid.push({caseId:testCase.id,run,reason});
    }),options.concurrency);
    if(skillDigest(skillDirectory)!==manifest.skillHash)throw Error('Skill source changed during measurement; use a fresh --out');
    const order=(a,b)=>a.caseId.localeCompare(b.caseId)||a.run-b.run;
    const summary={...summarize(options.skill,runs.sort(order),invalid.sort(order),cases.map(c=>c.id)),...costs(pairs,options),engine:options.engine,judgeEngine:options.judgeEngine,model:manifest.model,judgeModel:manifest.judgeModel,effort:manifest.effort,judgeEffort:manifest.judgeEffort,runtimeVersions:manifest.runtimeVersions,caseHash:manifest.caseHash,skillHash:manifest.skillHash};
    const savedSummary=await checkpoint(join(out,'summary.json'),async()=>summary);
    if(JSON.stringify(savedSummary)!==JSON.stringify(summary))throw Error('Saved summary mismatch; use a fresh --out');
    const reportFile=join(out,'report.md'),expectedReport=report(summary);
    if(existsSync(reportFile)){
      if(readFileSync(reportFile,'utf8')!==expectedReport)throw Error('Saved report mismatch; preserve artifacts and use a fresh --out');
    }else writeAtomic(reportFile,expectedReport);
    return summary;
  } finally { rmSync(lock,{recursive:true}); }
}
export async function runCli(args,{write=console.log,runner=runAgent}={}) {
  const options=parseArgs(args);
  if(options.validate){write(`Validated ${validateLibrary(CASES_ROOT).length} cases (offline).`);return;}
  if(options.compare){write(compare(...options.compare.map(dir=>readJson(join(dir,'summary.json')))));return;}
  if(process.env.CI || process.env.GIT_INDEX_FILE)throw Error('Live evaluation is forbidden in CI and hooks');
  const summary=await evaluate(options,{runner,log:message=>process.stderr.write(message+'\n')});
  write(report(summary));
  return summary;
}
