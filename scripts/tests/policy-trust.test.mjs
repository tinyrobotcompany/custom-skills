import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {checkBranch} from '../repository-checks.mjs';

const read=path=>readFileSync(new URL(`../../${path}`,import.meta.url),'utf8');

test('branch and title policy runs from the base commit, with PR metadata passed only as data',()=>{
 const workflow=read('.github/workflows/pr-checks.yaml');
 assert.match(workflow,/^  pull_request:/m,'bootstrap metadata checks must run before their workflow exists on main');
 assert.doesNotMatch(workflow,/^  pull_request_target:/m);
 assert.equal([...workflow.matchAll(/ref: \$\{\{ github\.event\.pull_request\.base\.sha \}\}/g)].length,2);
 assert.match(workflow,/git show \"\$HEAD_SHA:scripts\/repository-checks\.mjs\"/);
 assert.match(workflow,/Base commit has no policy script; bootstrap requires human review/);
 assert.doesNotMatch(workflow,/secrets\.|contents: write/);
 assert.doesNotMatch(workflow,/run:[^\n]*\$\{\{/,'PR metadata must reach scripts through env, not inline expressions');
 assert.match(workflow,/AUTHOR: \$\{\{ github\.event\.pull_request\.user\.login \}\}/);
});
test('the changeset gate runs the policy script from the base commit, not the PR checkout',()=>{
 const workflow=read('.github/workflows/ci.yaml');
 assert.match(workflow,/ref: \$\{\{ github\.event\.pull_request\.base\.sha \}\}\n\s+path: \.artifacts\/trusted/);
 assert.match(workflow,/node "\$policy" changeset/);
 assert.doesNotMatch(workflow,/node scripts\/repository-checks\.mjs changeset/);
});
test('Dependabot branches pass only for the Dependabot author, and its titles are conventional',()=>{
 checkBranch('dependabot/github_actions/actions-abc123','dependabot[bot]');
 assert.throws(()=>checkBranch('dependabot/github_actions/actions-abc123','someone'));
 assert.throws(()=>checkBranch('dependabot/github_actions/actions-abc123'));
 assert.match(read('.github/dependabot.yml'),/commit-message:\n\s+prefix: ci/);
});
test('the required security audit runs the base commit\'s security scripts for pull requests',()=>{
 const workflow=read('.github/workflows/security-audit.yaml');
 assert.match(workflow,/ref: \$\{\{ github\.event\.pull_request\.base\.sha \}\}\n\s+path: \.artifacts\/trusted/);
 assert.match(workflow,/sh "\$POLICY_DIR\/security\.sh" "\$GITHUB_WORKSPACE"/);
 assert.match(workflow,/node "\$POLICY_DIR\/check-sarif\.mjs"/);
 assert.doesNotMatch(workflow,/run: sh scripts\/security\.sh|run: node scripts\/check-sarif\.mjs/,'PR copies of the policy scripts must not run');
});

test('metadata workflow executes base policy and validates bootstrap metadata',async t=>{
 const {mkdirSync,mkdtempSync,writeFileSync,rmSync}=await import('node:fs');
 const {resolve,join}=await import('node:path');
 const {spawnSync}=await import('node:child_process');
 mkdirSync('.artifacts',{recursive:true});const root=mkdtempSync(resolve('.artifacts/pr-policy-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 mkdirSync(join(root,'scripts'));mkdirSync(join(root,'bin'));
 const blocks=[...read('.github/workflows/pr-checks.yaml').matchAll(/        run: \|\n((?:          .*\n?)+)/g)].map(m=>m[1].replace(/^          /gm,''));
 assert.equal(blocks.length,2);
 const policy=read('scripts/repository-checks.mjs');
 writeFileSync(join(root,'bootstrap.mjs'),policy);
 writeFileSync(join(root,'bin/git'),'#!/bin/sh\ncase "$1" in fetch) exit 0;; show) cat bootstrap.mjs;; *) exit 99;; esac\n',{mode:0o755});
 const env={...process.env,PATH:join(root,'bin')+':'+process.env.PATH,HEAD_SHA:'a'.repeat(40),BRANCH:'fix/bootstrap',AUTHOR:'owner',PR_TITLE:'fix: bootstrap metadata'};
 const run=(block,overrides={})=>spawnSync('sh',['-eu','-c',block],{cwd:root,env:{...env,...overrides},encoding:'utf8'});
 for(const block of blocks){const result=run(block);assert.equal(result.status,0,result.stderr);assert.match(result.stdout,/bootstrap requires human review/);}
 assert.notEqual(run(blocks[0],{BRANCH:'bad branch'}).status,0);
 assert.notEqual(run(blocks[1],{PR_TITLE:'invalid title'}).status,0);
 writeFileSync(join(root,'scripts/repository-checks.mjs'),"throw Error('base policy selected');");
 for(const block of blocks){const result=run(block);assert.notEqual(result.status,0);assert.match(result.stderr,/base policy selected/);assert.doesNotMatch(result.stdout,/bootstrap requires human review/);}
});
