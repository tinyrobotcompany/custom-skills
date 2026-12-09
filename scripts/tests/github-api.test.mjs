import assert from 'node:assert/strict';
import { test } from 'node:test';
import { githubApi, waitForChecks } from '../github-api.mjs';

test('authenticated API rejects redirects, handles optional 404 and sanitises errors',async()=>{
 let options;const api=githubApi('fixture-token',async(url,init)=>{options=init;return Response.json({ok:true});});
 assert.deepEqual(await api('GET','/repos/tinyrobotcompany/plugins'),{ok:true});assert.equal(options.redirect,'error');
 await api('POST','/repos/tinyrobotcompany/plugins',{x:1});assert.equal(options.body,'{"x":1}');
 const missing=githubApi('fixture-token',async()=>new Response('private response',{status:404}));
 assert.equal(await missing('GET','/repos/tinyrobotcompany/plugins',undefined,true),null);
 await assert.rejects(missing('GET','/repos/tinyrobotcompany/plugins'),/^Error: GitHub request failed: 404/);
 assert.throws(()=>githubApi(''),/token/i);
 await assert.rejects(api('GET','https://example.invalid'),/path/i);
});
test('waits for exact-SHA checks from GitHub Actions and skips superseded source commits',async()=>{
 const sha='a'.repeat(40);let slept=0;
 const api=async(method,path)=>path.endsWith('/git/ref/heads/main')?{object:{sha}}:{check_runs:['CI Required','Security Audit Required'].map(name=>({name,app:{id:15368},status:slept?'completed':'in_progress',conclusion:slept?'success':null}))};
 assert.equal(await waitForChecks(api,sha,async()=>slept++,2),true);assert.equal(slept,1);
 assert.equal(await waitForChecks(async()=>({object:{sha:'b'.repeat(40)}}),sha),false);
 await assert.rejects(waitForChecks(api,'main'),/commit/i);
});
test('failed, missing and spoofed validation cannot release a package',async()=>{
 const sha='a'.repeat(40);
 for(const checks of [[],[{name:'CI Required',app:{id:15368},status:'completed',conclusion:'failure'}],[{name:'CI Required',app:{id:1},status:'completed',conclusion:'success'}]]){
  const api=async(method,path)=>path.endsWith('/git/ref/heads/main')?{object:{sha}}:{check_runs:checks};
  await assert.rejects(waitForChecks(api,sha,async()=>{},1),/validation/i);
 }
});

test('default polling permits checks completing after twenty minutes',async()=>{
 const sha='a'.repeat(40);let elapsed=0;
 const api=async(method,path)=>path.endsWith('/git/ref/heads/main')?{object:{sha}}:{check_runs:elapsed>=21*60*1000?['CI Required','Security Audit Required'].map(name=>({name,app:{id:15368},status:'completed',conclusion:'success'})):[]};
 assert.equal(await waitForChecks(api,sha,async ms=>{elapsed+=ms;}),true);
 assert.equal(elapsed,21*60*1000);
});
test('the API client also reaches the GraphQL endpoint, needed to enable auto-merge',async()=>{
 const {AUTO_MERGE_MUTATION}=await import('../github-api.mjs');
 let url;const api=githubApi('fixture-token',async(u)=>{url=u;return Response.json({data:{}});});
 assert.deepEqual(await api('POST','/graphql',{query:(await import('../github-api.mjs')).PLUGINS_PR_QUERY,variables:{number:1}}),{data:{}});
 assert.equal(url,'https://api.github.com/graphql');
});
// Codex review (e18f6ca): GraphQL is one endpoint, so only the auto-merge mutation may pass.
test('the API client refuses every GraphQL operation except the auto-merge mutation',async()=>{
 const {AUTO_MERGE_MUTATION}=await import('../github-api.mjs');
 let sent=0;const api=githubApi('fixture-token',async()=>{sent++;return Response.json({data:{}});});
 for(const body of [{query:'{viewer{login}}'},{query:'mutation{deleteRepository(input:{repositoryId:"x"}){clientMutationId}}'},undefined,{query:AUTO_MERGE_MUTATION+' '}])
  await assert.rejects(api('POST','/graphql',body),/GraphQL/);
 await assert.rejects(api('GET','/graphql'),/GraphQL/);
 assert.equal(sent,0);
});
// Codex review (fb98396): PR node IDs are global, so auto-merge is allowed only for an ID this
// client itself resolved inside tinyrobotcompany/plugins.
test('auto-merge is allowed only for a pull request this client found in the plugins repository',async()=>{
 const {AUTO_MERGE_MUTATION,PLUGINS_PR_QUERY}=await import('../github-api.mjs');
 assert.match(PLUGINS_PR_QUERY,/repository\(owner:"tinyrobotcompany",name:"plugins"\)/);
 const sent=[];const api=githubApi('fixture-token',async(url,init)=>{const body=JSON.parse(init.body);sent.push(body);
  return Response.json(body.query===PLUGINS_PR_QUERY?{data:{repository:{pullRequest:{id:'PR_plugins_7'}}}}:{data:{}});});
 const head='a'.repeat(40);
 await assert.rejects(api('POST','/graphql',{query:AUTO_MERGE_MUTATION,variables:{id:'PR_elsewhere',head}}),/GraphQL/);
 for(const number of [0,-1,'7',1.5])await assert.rejects(api('POST','/graphql',{query:PLUGINS_PR_QUERY,variables:{number}}),/GraphQL/);
 await api('POST','/graphql',{query:PLUGINS_PR_QUERY,variables:{number:7}});
 await api('POST','/graphql',{query:AUTO_MERGE_MUTATION,variables:{id:'PR_plugins_7',head}});
 await assert.rejects(api('POST','/graphql',{query:AUTO_MERGE_MUTATION,variables:{id:'PR_elsewhere',head}}),/GraphQL/);
 assert.equal(sent.length,2);
 // Another client instance has not resolved the ID.
 await assert.rejects(githubApi('fixture-token',async()=>Response.json({}))('POST','/graphql',{query:AUTO_MERGE_MUTATION,variables:{id:'PR_plugins_7',head}}),/GraphQL/);
});
