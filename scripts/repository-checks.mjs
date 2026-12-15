import {
  readFileSync,
  readdirSync,
  existsSync,
} from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function checkPluginVersions(paths,previous,next,pluginSkills){
 for(const name of Object.keys(previous))if(!Object.hasOwn(next,name))throw Error('Plugin removal requires an explicit migration: '+name);
 for(const [name,version] of Object.entries(next)){
  const skills=pluginSkills(name,version);
  const changed=paths.some(path=>path.startsWith(`plugins/${name}/`)||skills.some(skill=>path.startsWith(skill+'/'))||['LICENSE','scripts/build-security-plugin.mjs','scripts/plugin-content.mjs','scripts/plugin-content.json'].includes(path));
  checkPluginVersion(previous[name]??null,version,changed);
 }
}

export function checkBranch(branch, author) {
  if(author==='dependabot[bot]'&&/^dependabot\/[a-z0-9_.-]+(\/[a-z0-9_.-]+)*$/i.test(branch))return;
  if(!/^(feature|feat|fix|chore|docs|refactor|test|ci)\/[a-z0-9][a-z0-9_-]*(\/[a-z0-9][a-z0-9_-]*)?$/.test(branch))throw Error('Invalid branch name');
}
export function checkTitle(title) {
  if(title.length>100||!/^(feat|fix|chore|docs|refactor|test|ci|perf|build|revert)(\([a-z0-9_/-]+\))?!?: [^\r\n]+$/.test(title))throw Error('Invalid Conventional Commit title');
}
function parseNote(text, expectedPackage) {
  const match=text.match(/^---[ \t]*\r?\n[ \t]*"([a-z0-9-]+)"[ \t]*:[ \t]*(patch|minor|major)[ \t]*\r?\n---[ \t]*\r?\n([\s\S]+)$/);
  if(!match||!match[3].trim())throw Error('Invalid or empty changeset');
  if(!['custom-skills','plugins'].includes(expectedPackage)||match[1]!==expectedPackage)throw Error('Changeset package does not match the repository');
  return {bump:match[2],text:match[3].trim()};
}
// True when a diff only moves pinned GitHub Actions to other full commit SHAs: the
// standard exempts such pure CI-version-pin updates (e.g. Dependabot) from changesets.
export function isActionPinOnly(paths, diff) {
  if(!paths.length||!paths.every(p=>/^\.github\/workflows\/[^/]+\.ya?ml$/.test(p)))return false;
  const changed=diff.split('\n').filter(line=>/^[+-]/.test(line)&&!/^(\+\+\+|---) /.test(line));
  return changed.length>0&&changed.every(line=>/^[+-]\s*(-\s+)?uses:\s*[A-Za-z0-9_.\/-]+@[a-f0-9]{40}(\s+#.*)?\s*$/.test(line));
}
export function checkChangeset(paths, contents, expectedPackage='custom-skills', pinOnly=false) {
  // Validate every added or edited note first: a malformed one would break the release later.
  const notes=paths.filter(p=>/^\.changeset\/[^/]+\.md$/.test(p)&&p!=='.changeset/README.md'&&contents[p]);
  notes.forEach(p=>parseNote(contents[p],expectedPackage));
  const releasable=paths.some(p=>!/^README\.md$|^LICENSE$|^docs\/|^\.changeset\//.test(p));
  if(releasable&&!pinOnly&&!notes.length)throw Error('Releasable changes require a changeset');
}
export function checkPluginVersion(previous,next,changed) {
  const parse=value=>{if(!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(value))throw Error('Invalid plugin version');return value.split('.').map(Number);};
  const after=parse(next);if(!previous)return;
  const before=parse(previous);const index=after.findIndex((part,i)=>part!==before[i]);
  if((changed&&index<0)||(index>=0&&after[index]<before[index]))throw Error('Changed plugin content requires a greater version');
}
export function checkWorkflow(text) {
  if(!/^permissions:/m.test(text)||/permissions:\s*(write-all|read-all)/.test(text))throw Error('Explicit minimal workflow permissions required');
  for(const match of text.matchAll(/\buses:\s*([^\s#]+)/g)) {
    if(!/^[a-zA-Z0-9_.\/-]+@[a-f0-9]{40}$/.test(match[1]))throw Error(`Action must be pinned: ${match[1]}`);
  }
  if(/^\s*environment:/m.test(text))throw Error('GitHub Environments require an approved exception');
}
// Every skill folder must have a row in the §1 routing table of the shared AGENTS.md, so
// agents know when to load it, and every row must name a skill that exists.
export function checkSkillRouting(skills, agentsText) {
  const section=agentsText.split(/^## /m).find(part=>/^1\. /.test(part))??'';
  const rows=section.split('\n').filter(line=>/^\|/.test(line)&&!/^\|[\s|:-]+\|$/.test(line)).slice(1);
  if(!rows.length)throw Error('global-instructions/AGENTS.md §1 has no skill routing table');
  const routed=new Set(rows.flatMap(row=>[...row.split('|').at(-2).matchAll(/`([a-z0-9-]+)`/g)].map(m=>m[1])));
  const missing=skills.filter(name=>!routed.has(name)).sort();
  const stale=[...routed].filter(name=>!skills.includes(name)).sort();
  if(missing.length)throw Error(`Skills not routed in global-instructions/AGENTS.md: ${missing.join(', ')}. Add a row to the §1 table.`);
  if(stale.length)throw Error(`global-instructions/AGENTS.md routes skills that do not exist: ${stale.join(', ')}`);
}
// Rules the shared instructions must state, each in its own section, so no edit can drop
// or move one unnoticed. A section is the text under the "## " heading that starts with it.
const AGENTS='global-instructions/AGENTS.md',CLAUDE='global-instructions/CLAUDE.md';
const MANDATORY='These instructions are mandatory';
export const INSTRUCTION_RULES=[
  {file:AGENTS,section:MANDATORY,name:'instructions are mandatory',pattern:/mandatory, not guidance/},
  {file:AGENTS,section:MANDATORY,name:'purpose, not visible step',pattern:/followed only when its purpose is met/},
  {file:AGENTS,section:MANDATORY,name:'stop instead of partial compliance',pattern:/Never follow part of a rule and report it as done/},
  {file:AGENTS,section:'2. ',name:'no merge proposed while a check fails or a finding is open',pattern:/Never propose a merge/},
  {file:AGENTS,section:'4. ',name:'TDD is mandatory',pattern:/TDD is mandatory for every behaviour change/},
  {file:AGENTS,section:'4. ',name:'behaviours first',pattern:/\*\*Behaviours first\.\*\*/},
  {file:AGENTS,section:'4. ',name:'evidence of the TDD order',pattern:/\*\*Evidence of the order\.\*\*/},
  {file:AGENTS,section:'4. ',name:'test rules, not just cases',pattern:/\*\*Test rules, not just cases\.\*\*/},
  {file:AGENTS,section:'4. ',name:'a finding names a class',pattern:/A finding names a class of bug/},
  {file:AGENTS,section:'4. ',name:'two-round stop',pattern:/\*\*Two-round stop\.\*\*/},
  {file:AGENTS,section:'6. ',name:'Instruction check in every PR',pattern:/\*\*Instruction check\*\*/},
  {file:AGENTS,section:'6. ',name:'local review before every push',pattern:/^### Local review before every push$/m},
  {file:AGENTS,section:'6. ',name:'local review never in the hook',pattern:/never run in the hook/},
  {file:AGENTS,section:'6. ',name:'local review in addition to Codex Review',pattern:/in addition to CI's `Codex Review`/},
  {file:AGENTS,section:'6. ',name:'push once',pattern:/One push per finding is not "push once"/},
  {file:AGENTS,section:'14. ',name:'done: behaviours tested before the code',pattern:/behaviours and rules were stated/},
  {file:AGENTS,section:'14. ',name:'done: local review on the final diff',pattern:/local review ran on the final diff/},
  {file:AGENTS,section:'Codex-specific notes',name:'Codex local review command',pattern:/`codex review --base [^`]+`/},
  {file:AGENTS,section:'Codex-specific notes',name:'Codex /review preset',pattern:/`\/review` with the preset "Review against a base branch/},
  {file:CLAUDE,section:'Using the skills in Claude Code',name:'Claude local review command',pattern:/`\/code-review [a-z]+`/},
];
// One lookup for every section, so the rule checks and the order check cannot disagree.
function sectionIndex(text,start) {
  const index=text.split(/^## /m).findIndex((part,i)=>i>0&&part.startsWith(start));
  if(index<0)throw Error(`section "${start}" not found`);
  return index;
}
export function instructionSection(text,start) {
  return text.split(/^## /m)[sectionIndex(text,start)];
}
export function checkInstructionRules(files) {
  for(const rule of INSTRUCTION_RULES) {
    let section;
    try{section=instructionSection(files[rule.file]??'',rule.section);}catch(error){throw Error(`${rule.file}: ${error.message}`);}
    if(!rule.pattern.test(section))throw Error(`${rule.file}: ${rule.name} is missing from its section "${rule.section}"`);
  }
  const text=files[AGENTS];
  let order;
  try{order=sectionIndex(text,MANDATORY)<sectionIndex(text,'1. ');}catch(error){throw Error(`${AGENTS}: ${error.message}`);}
  if(!order)throw Error(`${AGENTS}: the mandatory section must come before §1`);
}
export function releasePlan(previousTag, texts, existingTag, expectedPackage='custom-skills') {
  if(!texts.length)return null;
  const notes=texts.map(text=>parseNote(text,expectedPackage));
  const index={major:0,minor:1,patch:2};
  const bump=Math.min(...notes.map(n=>index[n.bump]));
  const parts=(previousTag??'v0.0.0').slice(1).split('.').map(Number);
  if(parts.length!==3||parts.some(n=>!Number.isSafeInteger(n)||n<0))throw Error('Invalid release tag');
  parts[bump]++;for(let i=bump+1;i<3;i++)parts[i]=0;
  const next=`v${parts.join('.')}`;
  // A tag already on the commit is only reused when it is this release (a retried run).
  if(existingTag&&existingTag!==next)throw Error(`Existing tag ${existingTag} on the release commit does not match the computed next version ${next}`);
  return {tag:next,notes:['major','minor','patch'].filter(type=>notes.some(n=>n.bump===type)).map(type=>`## ${type}\n\n`+notes.filter(n=>n.bump===type).map(n=>n.text).join('\n\n')).join('\n\n')+'\n'};
}

if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const mode=process.argv[2];
  if(mode==='branch')checkBranch(process.env.BRANCH??'',process.env.AUTHOR);
  else if(mode==='title')checkTitle(process.env.PR_TITLE??'');
  else if(mode==='workflows') {
    for(const name of readdirSync('.github/workflows'))if(/\.ya?ml$/.test(name))checkWorkflow(readFileSync(`.github/workflows/${name}`,'utf8'));
  } else if(mode==='skills') {
    const skills=readdirSync('.',{withFileTypes:true}).filter(e=>e.isDirectory()&&!e.name.startsWith('.')&&existsSync(`${e.name}/SKILL.md`)).map(e=>e.name);
    checkSkillRouting(skills,readFileSync('global-instructions/AGENTS.md','utf8'));
  } else if(mode==='instructions') {
    checkInstructionRules(Object.fromEntries([AGENTS,CLAUDE].map(path=>[path,readFileSync(path,'utf8')])));
  } else if(mode==='changeset') {
    const base=process.env.BASE_SHA;
    if(!/^[a-f0-9]{40}$/.test(base??''))throw Error('BASE_SHA must identify the target commit');
    const paths=execFileSync('git',['diff','--name-only','--diff-filter=ACMRD',`${base}...HEAD`],{encoding:'utf8'}).trim().split('\n').filter(Boolean);
    const contents=Object.fromEntries(paths.filter(p=>p.startsWith('.changeset/')&&existsSync(p)).map(p=>[p,readFileSync(p,'utf8')]));
    const diff=execFileSync('git',['diff','-U0','--no-ext-diff',`${base}...HEAD`],{encoding:'utf8'});
    checkChangeset(paths,contents,process.env.GITHUB_REPOSITORY?.split('/')[1]??'custom-skills',isActionPinOnly(paths,diff));
    {
      // Resolve policy dependencies beside this trusted script, never from the PR checkout.
      const {pluginSkills}=await import('./plugin-content.mjs');
      const previousPaths=execFileSync('git',['ls-tree','-r','--name-only',base,'--','plugins/'],{encoding:'utf8'}).trim().split('\n').filter(path=>/^plugins\/[^/]+\/plugin.json$/.test(path));
      const previous=Object.fromEntries(previousPaths.map(path=>[path.split('/')[1],JSON.parse(execFileSync('git',['show',base+':'+path],{encoding:'utf8'})).version]));
      const next=existsSync('plugins')?Object.fromEntries(readdirSync('plugins',{withFileTypes:true}).filter(entry=>entry.isDirectory()).map(entry=>[entry.name,JSON.parse(readFileSync(`plugins/${entry.name}/plugin.json`,'utf8')).version])):{};
      checkPluginVersions(paths,previous,next,pluginSkills);
    }
  } else throw Error('Expected branch, title, workflows, skills, instructions or changeset');
}
