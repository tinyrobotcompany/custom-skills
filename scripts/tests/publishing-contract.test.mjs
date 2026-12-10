import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';

// Snapshot extracted from action.yml at the exact pinned commit, not a floating version.
const contract=JSON.parse(readFileSync(new URL('./fixtures/create-app-token-inputs.json',import.meta.url),'utf8'));
const workflow=readFileSync(new URL('../../.github/workflows/publish-plugins.yaml',import.meta.url),'utf8');

function checkTokenStep(text) {
 const match=text.match(/uses: actions\/create-github-app-token@([a-f0-9]+)[^\n]*\n        with:\n([\s\S]*?)(?=      -|$)/);
 assert.ok(match,'Token action must have an explicit input block');
 assert.equal(match[1],contract.commit,'Refresh the upstream contract when changing the action pin');
 const inputs=Object.fromEntries([...match[2].matchAll(/^          ([a-z0-9-]+): (.+)$/gm)].map(([,name,value])=>[name,value]));
 for(const name of Object.keys(inputs))assert.ok(contract.inputs.includes(name),`Unsupported upstream input: ${name}`);
 // The client ID is not secret, but it may be stored as a variable or a secret; both work.
 assert.equal(inputs['client-id'],'${{ vars.PLUGIN_PUBLISH_CLIENT_ID || secrets.PLUGIN_PUBLISH_CLIENT_ID }}');
 assert.equal(inputs['private-key'],'${{ secrets.PLUGIN_PUBLISH_APP_PRIVATE_KEY }}');
 assert.equal(inputs.owner,'tinyrobotcompany');
 assert.equal(inputs.repositories,'plugins');
 assert.equal(inputs['permission-contents'],'write');
 assert.equal(inputs['permission-pull-requests'],'write');
}

test('publisher matches the pinned v3 input contract and limits token access to plugins',()=>{
 checkTokenStep(workflow);
});
test('contract check detects unsupported inputs, stale snapshots and widened token scope',()=>{
 for(const changed of [workflow.replace('          client-id:','          oauth-client-id:'),workflow.replace(contract.commit,'a'.repeat(40)),workflow.replace('repositories: plugins','repositories: plugins,custom-skills')]){
  assert.throws(()=>checkTokenStep(changed));
 }
});

test('the configuration check accepts the client ID as a variable or a secret',()=>{
 const step=workflow.match(/- name: Require publisher configuration\n        env:\n([\s\S]*?)        run:/);
 assert.ok(step,'configuration check step must exist');
 assert.match(step[1],/CLIENT_ID: \$\{\{ vars\.PLUGIN_PUBLISH_CLIENT_ID \|\| secrets\.PLUGIN_PUBLISH_CLIENT_ID \}\}/);
});
test('every bundled skill change triggers the normal publication workflow',()=>{
 const content=JSON.parse(readFileSync(new URL('../plugin-content.json',import.meta.url),'utf8'));
 for(const skill of Object.keys(content.assets))assert.ok(workflow.includes(`- '${skill}/**'`),skill);
});
