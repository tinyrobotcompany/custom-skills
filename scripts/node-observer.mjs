import {commit,validPlan} from './observation-plan.mjs';
import {execFileSync,spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {lstatSync,mkdirSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {dirname,join,resolve} from 'node:path';
import {isDeepStrictEqual} from 'node:util';

const hash = data => createHash('sha256').update(data).digest('hex');
const digest = entries => hash(JSON.stringify(entries.map(([file,bytes])=>[file,hash(bytes)])));
const read = file => JSON.parse(readFileSync(file,'utf8'));
const git = (...args) => execFileSync('git',['--no-replace-objects','--literal-pathspecs',...args],{
  env:{PATH:process.env.PATH,GIT_NO_LAZY_FETCH:'1',GIT_TERMINAL_PROMPT:'0'},stdio:'pipe',timeout:10000,
});
function requireRule(condition, message) {
  if (!condition) throw new Refusal(message);
}

function snapshot(revision, paths) {
  const tree = revision ? git('ls-tree','-z',revision,'--',...paths) : git('ls-files','-s','-z','--',...paths);
  const objects = new Map();
  for (const entry of tree.toString().split('\0').filter(Boolean)) {
    const [meta,file] = entry.split('\t');
    const [mode,kind,id] = meta.split(' ');
    requireRule(['100644','100755'].includes(mode) && (revision ? kind==='blob' : id==='0'), 'Unsupported Git entry');
    objects.set(file, revision ? id : kind);
  }
  return paths.map(file => {
    requireRule(objects.has(file),'Missing snapshot file');
    return [file,git('cat-file','blob',objects.get(file))];
  });
}

function execute(files, scenario) {
  const scratch = resolve('.artifacts');
  mkdirSync(scratch,{recursive:true});
  requireRule(lstatSync(scratch).isDirectory(),'Unsafe scratch directory');
  const cwd = mkdtempSync(join(scratch,'node-observation-'));
  try {
    for (const [file,bytes] of files) {
      const target = join(cwd,file);
      mkdirSync(dirname(target),{recursive:true});
      writeFileSync(target,bytes,{flag:'wx'});
    }
    const reporter = new URL('./node-observer-reporter.mjs',import.meta.url);
    const child = spawnSync(process.execPath,['--test','--test-reporter='+reporter,scenario.file],
      {cwd,env:{HOME:cwd,TMPDIR:cwd,TZ:'UTC'},encoding:'utf8',timeout:10000,killSignal:'SIGKILL'});
    requireRule(child.status===0 || child.status===1,'Test process failed');
    const tests = JSON.parse(child.stdout);
    const [test] = tests;
    requireRule(tests.length===1 && test.name===scenario.test && !test.skipped,'Expected exactly one named test');
    requireRule(child.status===(test.passed ? 0 : 1),'Unexpected process status');
    return {count:1,result:test.passed ? 'passed':'failed',failure:test.assertion};
  } finally {
    rmSync(cwd,{recursive:true,force:true});
  }
}

class Refusal extends Error {}

// Check all file identities before executing any scenario. The final replay uses no index data.
function prepare(base, row, head, saved) {
  const {file,fixtures,sources,test,rule,kind,expected} = row;
  const inputs = snapshot(head,[file,...fixtures]);
  const prior = snapshot(base,sources);
  const current = snapshot(head,sources);
  const identity = {test,rule,kind,expected,fixtures:digest(inputs),beforeSource:digest(prior)};
  const afterSource = digest(current);
  const unchanged = identity.beforeSource === afterSource;
  requireRule(head ? unchanged === (kind==='existing') : unchanged,'Unexpected production changes');
  if (head) {
    requireRule(saved && Object.keys(identity).every(k=>identity[k]===saved[k]),'Tests, fixtures or rules changed');
  }
  return {row,inputs,prior,current,identity,afterSource};
}

function baseline({row,inputs,prior,identity}) {
  const before = execute([...inputs,...prior],row);
  if (row.kind==='existing') requireRule(before.result==='passed','Expected a working safeguard');
  else requireRule(before.result==='failed' && before.failure===row.expected,'Expected assertion did not fail');
  return {...identity,before};
}

function observe(args) {
  const [phase,planPath,beforePath,head] = args;
  requireRule((args.length===2 && phase==='before') || (args.length===4 && phase==='after' && commit(head)),
    'Expected before PLAN or after PLAN BASELINE HEAD');
  const plan = read(planPath);
  requireRule(validPlan(plan),'Invalid observation plan');
  const {context,cases} = plan;
  const {base} = context;
  requireRule(git('rev-parse','--show-prefix').toString().trim()==='','Run from the repository root');
  requireRule(git('cat-file','-t',base).toString().trim()==='commit','Invalid base');
  const saved = head && read(beforePath);
  if (head) {
    requireRule(head!==base && git('cat-file','-t',head).toString().trim()==='commit','Invalid head');
    git('merge-base','--is-ancestor',base,head);
    requireRule(isDeepStrictEqual(saved?.context,context) && saved?.runs?.length===cases.length,'Baseline scope changed');
  }
  const snapshots = cases.map((row,i)=>prepare(base,row,head,saved?.runs?.[i]));
  const runs = snapshots.map(baseline);
  const record = {status:'observed',context,runs};
  if (!head) return record;
  requireRule(isDeepStrictEqual(saved,record),'Baseline replay differs from observation');
  return {context:{...context,head},runs:snapshots.map(({row,inputs,current,afterSource},i)=>{
    const after = execute([...inputs,...current],row);
    requireRule(after.result==='passed','Expected a passing final test');
    return {...runs[i],afterSource,after};
  })};
}

try {
  console.log(JSON.stringify(observe(process.argv.slice(2))));
} catch (error) {
  const reason = error instanceof Refusal ? error.message : 'Check input files, Git snapshots and test execution';
  console.log(JSON.stringify({status:'blocked',reason}));
  process.exitCode = 1;
}
