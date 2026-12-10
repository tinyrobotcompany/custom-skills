import assert from 'node:assert/strict';
import {test} from 'node:test';
import * as runner from '../publish-runner.mjs';
import {securityPackage} from './fixtures/security-package.mjs';
const sha='a'.repeat(40);
const sourceApi=async(method,path)=>path.endsWith('/git/ref/heads/main')?{object:{sha}}:{check_runs:['CI Required','Security Audit Required'].map(name=>({name,app:{id:15368},status:'completed',conclusion:'success'}))};

test('all packages are preflighted before the first publication',async()=>{
 let writes=0;
 const bad=securityPackage();bad['README.md']='x'.repeat(120000);
 await assert.rejects(runner.runPublications(sha,async()=>({object:{sha:'base'}}),{
  packages:()=>[securityPackage(),bad],sourceApi,load:async()=>({}),publish:async()=>{writes++;},
 }),/review.*limit/i);
 assert.equal(writes,0);
});
test('each publication waits for merge before the next package reads destination main',async()=>{
 let current={},merged=false,reads=0;const calls=[];
 const one=securityPackage(),two=securityPackage();
 for(const path of ['plugin.json','.claude-plugin/plugin.json','.codex-plugin/plugin.json']){
  const manifest=JSON.parse(two[path]);manifest.version='0.2.0';two[path]=JSON.stringify(manifest);
 }
 const result=await runner.runPublications(sha,async()=>({object:{sha:merged?'new-main':'old-main'}}),{
  packages:()=>[one,two],sourceApi,
  load:async()=>{reads++;calls.push('load');return current;},
  publish:async plan=>{calls.push('publish');if(calls.filter(c=>c==='publish').length===2){assert.equal(merged,true);assert.equal(plan.baseSha,'new-main');}current={...current,...plan.files};return 'https://github.com/tinyrobotcompany/plugins/pull/42';},
  waitForMerge:async()=>{calls.push('merge');merged=true;},
 });
 assert.equal(result.length,2);assert.equal(reads,3);
 assert.deepEqual(calls,['load','load','publish','merge','load','publish','merge']);
});
test('a failed or closed publication stops the batch without publishing later packages',async()=>{
 let writes=0;
 await assert.rejects(runner.runPublications(sha,async()=>({object:{sha:'base'}}),{
  packages:()=>[securityPackage(),securityPackage()],sourceApi,load:async()=>({}),
  publish:async()=>{writes++;return 'https://github.com/tinyrobotcompany/plugins/pull/42';},
  waitForMerge:async()=>{throw Error('Closed without merging');},
 }),/Closed/);
 assert.equal(writes,1);
});
test('merge polling refuses other repositories, closed PRs and timeouts',async()=>{
 const url='https://github.com/tinyrobotcompany/plugins/pull/42';
 await assert.rejects(runner.waitForPublicationMerge('https://github.com/other/repo/pull/42',async()=>({})),/publication URL/);
 await assert.rejects(runner.waitForPublicationMerge(url,async()=>({state:'closed',merged:false})),/closed/i);
 await assert.rejects(runner.waitForPublicationMerge(url,async()=>({state:'open'}),{deadline:0}),/Timed out/);
 let polls=0;
 await runner.waitForPublicationMerge(url,async()=>({merged:++polls===2,state:'open'}),{sleep:async()=>{}});
 assert.equal(polls,2);
});
test('five sequential two-minute reviews fit within the publication batch budget',async t=>{
 let now=Date.now(),current={};t.mock.method(Date,'now',()=>now);
 const packages=Array.from({length:5},(_,index)=>{
  const files=securityPackage();
  for(const path of ['plugin.json','.claude-plugin/plugin.json','.codex-plugin/plugin.json']){
   const manifest=JSON.parse(files[path]);manifest.version=`0.${index+1}.0`;files[path]=JSON.stringify(manifest);
  }
  return files;
 });
 const results=await runner.runPublications(sha,async()=>({object:{sha:'base'}}),{
  packages:()=>packages,sourceApi,load:async()=>current,
  publish:async plan=>{current={...current,...plan.files};return 'https://github.com/tinyrobotcompany/plugins/pull/42';},
  waitForMerge:async()=>{now+=2*60_000;},
 });
 assert.equal(results.length,5);
});
