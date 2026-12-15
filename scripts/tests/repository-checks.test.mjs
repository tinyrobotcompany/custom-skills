import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkBranch, checkTitle, checkChangeset, checkWorkflow, releasePlan } from '../repository-checks.mjs';

test('branch and title rules accept conventional names and reject malformed input',()=>{
 for(const name of ['feature/marketplace-bootstrap','feat/plugin','chore/sync-plugins-abc'])checkBranch(name);
 for(const name of ['main','bad name','feature/X'])assert.throws(()=>checkBranch(name));
 checkTitle('feat: add plugins');
 for(const title of ['bad title','feat: '+ 'x'.repeat(100),'feat: ok\nextra'])assert.throws(()=>checkTitle(title));
});
test('releasable changes require a valid human-readable changeset',()=>{
 checkChangeset(['README.md','docs/setup.md'],{});
 checkChangeset(['scripts/x.mjs','.changeset/x.md'],{'.changeset/x.md':'---\n"custom-skills": patch\n---\nPublish the package.\n'});
 assert.throws(()=>checkChangeset(['skills/x/SKILL.md'],{}));
 assert.throws(()=>checkChangeset(['scripts/x.mjs','.changeset/x.md'],{'.changeset/x.md':'---\n"custom-skills": patch\n---\n'}));
});
test('workflow controls reject floating actions, write-all and missing permissions',()=>{
 checkWorkflow('permissions:\n  contents: read\njobs:\n  test:\n    steps:\n      - uses: actions/checkout@'+'a'.repeat(40)+' # v6\n');
 for(const text of ['jobs: {}','permissions: write-all','permissions: read-all\n- uses: actions/checkout@v6'])assert.throws(()=>checkWorkflow(text));
});
test('releases use all notes, the highest bump, and the same tag on a retry',()=>{
 const notes=['---\n"custom-skills": patch\n---\nFix packaging.','---\n"custom-skills": minor\n---\nAdd plugin.'];
 const plan=releasePlan('v1.2.3',notes);
 assert.equal(plan.tag,'v1.3.0');assert.match(plan.notes,/Fix packaging/);assert.match(plan.notes,/Add plugin/);
 assert.equal(releasePlan('v1.2.3',notes,'v1.3.0').tag,'v1.3.0');
 assert.equal(releasePlan(null,[]),null);
 assert.equal(releasePlan(null,['---\n"custom-skills": major\n---\nBreaking change.']).tag,'v1.0.0');
 assert.throws(()=>releasePlan('v1.0.0',['invalid']));
});

test('CLI enforces branch/title validation and rejects unknown modes',async()=>{
 const {spawnSync}=await import('node:child_process');
 const script=new URL('../repository-checks.mjs',import.meta.url).pathname;
 for(const [mode,env,status] of [['branch',{BRANCH:'feat/plugin'},0],['title',{PR_TITLE:'feat: package'},0],['branch',{BRANCH:'main'},1],['unknown',{},1]]){
  const result=spawnSync(process.execPath,[script,mode],{encoding:'utf8',env:{...process.env,...env}});
  assert.equal(result.status,status,result.stderr);
 }
});

test('CLI requires release notes for deleted production files',async t=>{
 const {mkdtempSync,mkdirSync,writeFileSync,rmSync}=await import('node:fs');
 const {resolve,join}=await import('node:path');
 const {execFileSync,spawnSync}=await import('node:child_process');
 mkdirSync('.artifacts',{recursive:true});const root=mkdtempSync(resolve('.artifacts/changeset-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const env={...process.env};for(const key of ['GIT_DIR','GIT_INDEX_FILE','GIT_WORK_TREE','GIT_PREFIX'])delete env[key];
 const git=(...args)=>execFileSync('git',args,{cwd:root,env,encoding:'utf8'}).trim();
 git('init','-q','-b','main');git('config','user.name','Fixture');git('config','user.email','fixture@example.invalid');
 writeFileSync(join(root,'production.mjs'),'export const example=1;');git('add','.');git('commit','-qm','feat: fixture');const base=git('rev-parse','HEAD');
 git('rm','production.mjs');git('commit','-qm','feat: remove feature');
 const result=spawnSync(process.execPath,[new URL('../repository-checks.mjs',import.meta.url).pathname,'changeset'],{cwd:root,env:{...env,BASE_SHA:base},encoding:'utf8'});
 assert.notEqual(result.status,0);assert.match(result.stderr,/require a changeset/);
});

test('source plugin edits require a version increase before publication',async()=>{
 const {checkPluginVersion}=await import('../repository-checks.mjs');
 checkPluginVersion(null,'0.1.0',true);checkPluginVersion('0.1.0','0.1.0',false);checkPluginVersion('0.1.0','0.2.0',true);
 assert.throws(()=>checkPluginVersion('0.1.0','0.1.0',true),/greater version/);
 assert.throws(()=>checkPluginVersion('0.1.0','0.0.9',true),/greater version/);
 assert.throws(()=>checkPluginVersion('0.1.0','invalid',true),/version/);
});
test('every affected bundle needs a version bump, including shared build inputs',async()=>{
 const {checkPluginVersions:check}=await import('../repository-checks.mjs');
 const {pluginSkills}=await import('../plugin-content.mjs');
 const checkPluginVersions=(paths,previous,next)=>check(paths,previous,next,pluginSkills);
 const previous={'software-architecture':'0.1.0','engineering-delivery':'0.1.0'};
 assert.throws(()=>checkPluginVersions(['api-design/SKILL.md'],previous,previous),/greater version/);
 checkPluginVersions(['api-design/SKILL.md'],previous,{...previous,'software-architecture':'0.1.1'});
 checkPluginVersions(['clean-code/SKILL.md'],previous,previous); // Not in the 0.1.x delivery release.
 assert.throws(()=>checkPluginVersions(['LICENSE'],previous,previous),/greater version/);
 assert.throws(()=>checkPluginVersions([],previous,{'software-architecture':'0.1.0'}),/removal/i);
 checkPluginVersions([],{},previous);
});

test('changeset and release gates reject wrong-package and malformed frontmatter',()=>{
 const paths=['scripts/example.mjs','.changeset/example.md'];
 for(const header of ['"plugins": patch','"typo": minor','"custom-skills": patch\n"plugins": minor','garbage\n"custom-skills": patch']){
  const note=`---\n${header}\n---\nRelease note.`;
  assert.throws(()=>checkChangeset(paths,{'.changeset/example.md':note},'custom-skills'),/changeset|package/i);
  assert.throws(()=>releasePlan(null,[note],undefined,'custom-skills'),/changeset|package/i);
 }
 const note='---\n"plugins": patch\n---\nMarketplace update.';
 assert.equal(releasePlan(null,[note],undefined,'plugins').tag,'v0.0.1');
});

test('changed changesets are validated even when the PR is not releasable',()=>{
 const malformed='---\n"custom-skills": patch\n---\n';
 const wrongPackage='---\n"plugins": patch\n---\nRelease note.\n';
 for(const note of [malformed,wrongPackage]){
  assert.throws(()=>checkChangeset(['docs/guide.md','.changeset/x.md'],{'.changeset/x.md':note},'custom-skills'),/changeset|package/i,'docs-only PR');
  assert.throws(()=>checkChangeset(['.changeset/x.md'],{'.changeset/x.md':note},'custom-skills'),/changeset|package/i,'changeset-only PR');
 }
 checkChangeset(['docs/guide.md'],{},'custom-skills');
 checkChangeset(['.changeset/x.md'],{},'custom-skills');
 checkChangeset(['docs/guide.md','.changeset/x.md'],{'.changeset/x.md':'---\n"custom-skills": patch\n---\nDocument the guide.\n'},'custom-skills');
});

test('an existing tag on the release commit is reused only when it is the computed next version',()=>{
 const notes=['---\n"custom-skills": minor\n---\nAdd a skill.'];
 assert.equal(releasePlan('v1.2.3',notes,'v1.3.0').tag,'v1.3.0');
 assert.throws(()=>releasePlan('v1.2.3',notes,'v9.9.9'),/tag/i);
 assert.throws(()=>releasePlan('v1.2.3',notes,'v1.2.4'),/tag/i);
});

// Pure action-pin updates (e.g. Dependabot) are exempt from changesets, as the standard defines.
test('a PR that only changes pinned action versions needs no changeset',async()=>{
 const {isActionPinOnly}=await import('../repository-checks.mjs');
 const pin=(from,to)=>`diff --git a/.github/workflows/ci.yaml b/.github/workflows/ci.yaml\n--- a/.github/workflows/ci.yaml\n+++ b/.github/workflows/ci.yaml\n@@ -14 +14 @@ jobs:\n-      - uses: actions/checkout@${from} # v6\n+      - uses: actions/checkout@${to} # v7.0.1\n`;
 const a='a'.repeat(40),b='b'.repeat(40);
 assert.equal(isActionPinOnly(['.github/workflows/ci.yaml'],pin(a,b)),true);
 assert.equal(isActionPinOnly(['.github/workflows/ci.yaml'],pin(a,b).replace('+      - uses','+        uses')),true,'uses under a named step');
 assert.equal(isActionPinOnly(['.github/workflows/ci.yaml','scripts/x.mjs'],pin(a,b)),false,'other files changed');
 assert.equal(isActionPinOnly(['.github/workflows/ci.yaml'],pin(a,b)+'+        run: curl evil\n'),false,'a non-uses line changed');
 assert.equal(isActionPinOnly(['.github/workflows/ci.yaml'],pin(a,'v7')),false,'the new reference must still be a full SHA');
 assert.equal(isActionPinOnly([],''),false);
 checkChangeset(['.github/workflows/ci.yaml'],{},'custom-skills',true);
 assert.throws(()=>checkChangeset(['.github/workflows/ci.yaml'],{},'custom-skills',false),/changeset/);
});

test('CLI exempts a real action-pin-only commit from the changeset requirement',async t=>{
 const {mkdtempSync,mkdirSync,writeFileSync,rmSync}=await import('node:fs');
 const {resolve,join}=await import('node:path');
 const {execFileSync,spawnSync}=await import('node:child_process');
 mkdirSync('.artifacts',{recursive:true});const root=mkdtempSync(resolve('.artifacts/pins-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const env={...process.env};for(const key of ['GIT_DIR','GIT_INDEX_FILE','GIT_WORK_TREE','GIT_PREFIX'])delete env[key];
 const git=(...args)=>execFileSync('git',args,{cwd:root,env,encoding:'utf8'}).trim();
 git('init','-q','-b','main');git('config','user.name','Fixture');git('config','user.email','fixture@example.invalid');
 mkdirSync(join(root,'.github/workflows'),{recursive:true});
 const workflow=sha=>`permissions:\n  contents: read\njobs:\n  ci:\n    steps:\n      - uses: actions/checkout@${sha} # pinned\n      - run: echo ok\n`;
 writeFileSync(join(root,'.github/workflows/ci.yaml'),workflow('a'.repeat(40)));git('add','.');git('commit','-qm','ci: init');const base=git('rev-parse','HEAD');
 writeFileSync(join(root,'.github/workflows/ci.yaml'),workflow('b'.repeat(40)));git('commit','-qam','ci: bump');
 const run=()=>spawnSync(process.execPath,[new URL('../repository-checks.mjs',import.meta.url).pathname,'changeset'],{cwd:root,env:{...env,BASE_SHA:base},encoding:'utf8'});
 assert.equal(run().status,0,run().stderr);
 writeFileSync(join(root,'.github/workflows/ci.yaml'),workflow('b'.repeat(40)).replace('echo ok','echo changed'));git('commit','-qam','ci: change step');
 assert.notEqual(run().status,0,'a behaviour change in a workflow still needs a changeset');
});

test('every skill folder has a row in the AGENTS.md routing table, and every row names a real skill',async()=>{
 const {checkSkillRouting}=await import('../repository-checks.mjs');
 const agents=['# Title','','## 1. Use the skills','','| When you are… | Load |','|---|---|','| Changing files | `branch-discipline` (always first) |','| Writing code | `clean-code`, `test-driven-development` |','','## 2. Next','Mentions `not-a-skill` outside the table.'].join('\n');
 checkSkillRouting(['branch-discipline','clean-code','test-driven-development'],agents);
 assert.throws(()=>checkSkillRouting(['branch-discipline','clean-code','test-driven-development','ui-ux-design'],agents),/not routed in global-instructions\/AGENTS\.md: ui-ux-design/);
 assert.throws(()=>checkSkillRouting(['branch-discipline','clean-code'],agents),/routes skills that do not exist: test-driven-development/);
 assert.throws(()=>checkSkillRouting(['clean-code'],'## 1. Use the skills\n\nno table here\n'),/routing table/);
});

test('CLI checks the real skill folders against the real routing table',async t=>{
 const {spawnSync}=await import('node:child_process');
 const {mkdtempSync,mkdirSync,writeFileSync}=await import('node:fs');
 const {join}=await import('node:path');
 const script=new URL('../repository-checks.mjs',import.meta.url).pathname;
 const root=mkdtempSync(join(process.env.TMPDIR??'.artifacts','routing-'));
 mkdirSync(join(root,'global-instructions'));mkdirSync(join(root,'clean-code'));mkdirSync(join(root,'docs'));mkdirSync(join(root,'.system/hidden'),{recursive:true});
 writeFileSync(join(root,'clean-code/SKILL.md'),'---\nname: clean-code\n---\n');
 writeFileSync(join(root,'.system/hidden/SKILL.md'),'x');
 writeFileSync(join(root,'global-instructions/AGENTS.md'),'## 1. Use the skills\n\n| When | Load |\n|---|---|\n| Coding | `clean-code` |\n');
 assert.equal(spawnSync(process.execPath,[script,'skills'],{cwd:root,encoding:'utf8'}).status,0);
 mkdirSync(join(root,'new-skill'));writeFileSync(join(root,'new-skill/SKILL.md'),'---\nname: new-skill\n---\n');
 const result=spawnSync(process.execPath,[script,'skills'],{cwd:root,encoding:'utf8'});
 assert.equal(result.status,1);assert.match(result.stderr,/not routed in global-instructions\/AGENTS\.md: new-skill/);
});

// Every instruction rule is tested the same way against the real files: it passes where it
// is, and fails, by name, once it is removed from its own section, even if the same words
// still appear elsewhere in the file.
const instructionFiles=async()=>{
 const {readFileSync}=await import('node:fs');
 const read=path=>readFileSync(new URL('../../'+path,import.meta.url),'utf8');
 return {'global-instructions/AGENTS.md':read('global-instructions/AGENTS.md'),'global-instructions/CLAUDE.md':read('global-instructions/CLAUDE.md')};
};

test('each instruction rule must be stated in its own section, and a missing or moved one is named',async()=>{
 const {checkInstructionRules,INSTRUCTION_RULES,instructionSection}=await import('../repository-checks.mjs');
 const files=await instructionFiles();
 checkInstructionRules(files);
 for(const rule of INSTRUCTION_RULES){
  const section=instructionSection(files[rule.file],rule.section);
  const match=section.match(rule.pattern);assert.ok(match,rule.name);
  const moved=files[rule.file].replace(section,section.replace(new RegExp(rule.pattern.source,rule.pattern.flags.includes('g')?rule.pattern.flags:rule.pattern.flags+'g'),''))+'\n## 99. Elsewhere\n\n'+match[0]+'\n';
  const expected=`${rule.file}: ${rule.name} is missing from its section "${rule.section}"`;
  assert.throws(()=>checkInstructionRules({...files,[rule.file]:moved}),error=>error.message===expected,rule.name);
 }
});

test('the mandatory section comes before §1, and a missing section is an error',async()=>{
 const {checkInstructionRules}=await import('../repository-checks.mjs');
 const files=await instructionFiles();const agents=files['global-instructions/AGENTS.md'];
 const mandatory=agents.match(/^## These instructions are mandatory\n[\s\S]*?(?=^## )/m)[0];
 const late=agents.replace(mandatory,'')+'\n'+mandatory;
 assert.throws(()=>checkInstructionRules({...files,'global-instructions/AGENTS.md':late}),/before §1/);
 const renamedLate=late.replace('## These instructions are mandatory','## These instructions are mandatory (read first)');
 assert.throws(()=>checkInstructionRules({...files,'global-instructions/AGENTS.md':renamedLate}),/before §1/,'a renamed heading is found the same way as for the rules');
 assert.throws(()=>checkInstructionRules({...files,'global-instructions/AGENTS.md':agents.replace(/^## 1\. /m,'## One. ')}),/section "1\. " not found/);
 assert.throws(()=>checkInstructionRules({...files,'global-instructions/AGENTS.md':agents.replace(/^## 14\. /m,'## Fourteen. ')}),/section "14\. " not found/);
});

test('CLI checks the instruction files in the working directory and names a missing rule',async t=>{
 const {spawnSync}=await import('node:child_process');
 const {mkdtempSync,mkdirSync,writeFileSync,rmSync}=await import('node:fs');
 const {join,resolve}=await import('node:path');
 const script=new URL('../repository-checks.mjs',import.meta.url).pathname;
 mkdirSync('.artifacts',{recursive:true});const root=mkdtempSync(resolve('.artifacts/instructions-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 mkdirSync(join(root,'global-instructions'));
 const files=await instructionFiles();
 for(const [path,text] of Object.entries(files))writeFileSync(join(root,path),text);
 const run=()=>spawnSync(process.execPath,[script,'instructions'],{cwd:root,encoding:'utf8'});
 assert.equal(run().status,0,run().stderr);
 writeFileSync(join(root,'global-instructions/CLAUDE.md'),files['global-instructions/CLAUDE.md'].replace(/`\/code-review [a-z]+`/g,'a review'));
 const result=run();assert.equal(result.status,1);assert.match(result.stderr,/CLAUDE\.md: Claude local review command is missing/);
});
