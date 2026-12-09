import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {checkBranch} from '../repository-checks.mjs';

const read=path=>readFileSync(new URL(`../../${path}`,import.meta.url),'utf8');

test('branch and title policy runs from the base commit, with PR metadata passed only as data',()=>{
 const workflow=read('.github/workflows/pr-checks.yaml');
 assert.match(workflow,/^  pull_request_target:/m,'policy checks must use the trusted base workflow');
 assert.doesNotMatch(workflow,/^  pull_request:/m);
 assert.doesNotMatch(workflow,/^\s+ref:|head\.sha|head\.ref/m,'the PR head must never be checked out');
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
