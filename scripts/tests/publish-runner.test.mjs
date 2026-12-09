import assert from 'node:assert/strict';
import { test } from 'node:test';
import {securityPackage} from './fixtures/security-package.mjs';
import {prepareUpdate} from '../marketplace-publish.mjs';
import { loadExisting, runPublication } from '../publish-runner.mjs';

test('loads only managed destination files and refuses a truncated tree',async()=>{
 const paths=['plugins/security-and-compliance/plugin.json','.claude-plugin/marketplace.json','.github/workflows/ci.yaml'];
 const api=async(method,path)=>path.includes('/git/trees/')?{tree:paths.map(path=>({path,type:'blob',sha:path}))}:{content:Buffer.from('{}').toString('base64')};
 const files=await loadExisting(api);assert.equal(Object.keys(files).length,2);
 await assert.rejects(loadExisting(async()=>({truncated:true})),/truncated/i);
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
