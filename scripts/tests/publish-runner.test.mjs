import assert from 'node:assert/strict';
import { test } from 'node:test';
import {securityPackage} from './fixtures/security-package.mjs';
import {prepareUpdate} from '../marketplace-publish.mjs';
import { loadExisting, runPublication } from '../publish-runner.mjs';

test('loads only managed destination files and refuses a truncated tree',async()=>{
 const paths=['plugins/security-and-compliance/plugin.json','.claude-plugin/marketplace.json','.github/workflows/ci.yaml'];
 const api=async(method,path)=>path.includes('/git/commits/')?{tree:{sha:'tree'}}:path.includes('/git/trees/')?{tree:paths.map(path=>({path,type:'blob',sha:path}))}:{content:Buffer.from('{}').toString('base64')};
 const files=await loadExisting(api);assert.equal(Object.keys(files).length,2);
 await assert.rejects(loadExisting(async(method,path)=>path.includes('/git/commits/')?{tree:{sha:'tree'}}:{truncated:true}),/truncated/i);
});
test('a single-package refresh reads its files and shared catalogs, not other bundles',async()=>{
 const paths=['plugins/security-and-compliance/plugin.json','plugins/software-architecture/plugin.json','.claude-plugin/marketplace.json'];
 const reads=[];
 const api=async(method,path)=>{
  if(path.includes('/git/commits/'))return {tree:{sha:'tree'}};
  if(path.includes('/git/trees/'))return {tree:paths.map(path=>({path,type:'blob',sha:path}))};
  reads.push(path);return {content:Buffer.from('{}').toString('base64')};
 };
 const files=await loadExisting(api,'main','software-architecture');
 assert.deepEqual(Object.keys(files),paths.slice(1));assert.equal(reads.length,2);
});
test('runner publishes a built package and can skip an unchanged one',async()=>{
 const files=securityPackage();
 let published=false;
 const deps={sourceApi:async(method,path)=>path.endsWith('/git/ref/heads/main')?{object:{sha:'a'.repeat(40)}}:{check_runs:['CI Required','Security Audit Required'].map(name=>({name,app:{id:15368},status:'completed',conclusion:'success'}))},build:()=>files,load:async()=>({}),publish:async()=>{published=true;return 'pr-url';}};
 assert.equal(await runPublication('a'.repeat(40),async()=>({object:{sha:'b'.repeat(40)}}),deps),'pr-url');assert.equal(published,true);
 deps.load=async()=>prepareUpdate(files,'a'.repeat(40),{}).files;
 published=false;assert.equal(await runPublication('a'.repeat(40),async()=>({object:{sha:'b'.repeat(40)}}),deps),'Package unchanged');assert.equal(published,false);
});

test('package reader includes nested references and refuses symlinks',async t=>{
 const {mkdirSync,mkdtempSync,writeFileSync,symlinkSync,rmSync}=await import('node:fs');
 const {resolve,join}=await import('node:path');
 const {readPackage}=await import('../publish-runner.mjs');
 mkdirSync('.artifacts',{recursive:true});const root=mkdtempSync(resolve('.artifacts/read-package-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 mkdirSync(join(root,'skills'));writeFileSync(join(root,'skills/test.md'),'content');
 assert.deepEqual(readPackage(root),{'skills/test.md':'content'});
 symlinkSync(join(root,'skills/test.md'),join(root,'link'));assert.throws(()=>readPackage(root),/symlinks/);
});

// Codex review (5e53abc): destination contents are read from main's tree, not its commit SHA.
test('loadExisting resolves the destination commit to its tree before reading files',async()=>{
 const {loadExisting}=await import('../publish-runner.mjs');
 const calls=[];
 const api=async(method,path)=>{
  calls.push(path);
  if(path.endsWith('/git/commits/main-commit'))return {tree:{sha:'main-tree'}};
  if(path.includes('/git/trees/main-tree'))return {truncated:false,tree:[{path:'plugins/security-and-compliance/plugin.json',type:'blob',sha:'blob1'}]};
  if(path.endsWith('/git/blobs/blob1'))return {content:Buffer.from('{}').toString('base64')};
  throw Error('unexpected request '+path);
 };
 assert.deepEqual(await loadExisting(api,'main-commit'),{'plugins/security-and-compliance/plugin.json':'{}'});
 assert.equal(calls.some(p=>p.includes('/git/trees/main-commit')),false,'the commit SHA must not be used as a tree SHA');
});
test('the source commit is revalidated before auto-merge is enabled or a PR is merged',async()=>{
 const {runPublication}=await import('../publish-runner.mjs');
 for(const [method,path] of [['POST','/graphql'],['PUT','/repos/tinyrobotcompany/plugins/pulls/1/merge']]){
  let mainSha='a'.repeat(40);const sent=[];
  const sourceApi=async(m,p)=>p.endsWith('/git/ref/heads/main')?{object:{sha:mainSha}}:{check_runs:['CI Required','Security Audit Required'].map(name=>({name,app:{id:15368},status:'completed',conclusion:'success'}))};
  const deps={sourceApi,build:()=>securityPackage(),load:async()=>({}),publish:async(plan,api)=>{mainSha='c'.repeat(40);return api(method,path,{});}};
  await assert.rejects(runPublication('a'.repeat(40),async(m,p,b)=>{sent.push(p);return p.endsWith('/git/ref/heads/main')?{object:{sha:'b'.repeat(40)}}:{};},deps),/Superseded/);
  assert.equal(sent.includes(path),false);
 }
});
