import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {runPublication} from '../publish-runner.mjs';
import {securityPackage} from './fixtures/security-package.mjs';
const sha='a'.repeat(40), newer='b'.repeat(40);
const checks=()=>({check_runs:['CI Required','Security Audit Required'].map(name=>({name,app:{id:15368},status:'completed',conclusion:'success'}))});
function source(state) { return async(method,path)=>path.endsWith('/git/ref/heads/main')?{object:{sha:state.sha}}:checks(); }
function publication(state,advanceAt) {
 const writes=[];
 const api=async(method,path)=>{
  if(method==='POST')writes.push(path);
  if(path.includes('/pulls?'))return [];
  if(path.endsWith('/git/ref/heads/main'))return {object:{sha:newer}};
  if(path.includes('/git/ref/heads/chore'))return null;
  if(path.endsWith('/git/commits/'+newer))return {tree:{sha:'base-tree'}};
  if(path.endsWith('/git/trees'))return {sha:'tree'};
  if(path.endsWith('/git/commits')){if(advanceAt==='branch')state.sha=newer;return {sha:'commit'};}
  if(path.endsWith('/git/refs')&&advanceAt==='pr')state.sha=newer;
  return {html_url:'pr-url'};
 };
 return {writes,api};
}
for(const point of ['planning','branch','pr'])test('publication refuses superseded source at '+point,async()=>{
 const state={sha}; const f=publication(state,point);
 await assert.rejects(runPublication(sha,f.api,{sourceApi:source(state),build:()=>{if(point==='planning')state.sha=newer;return securityPackage();},load:async()=>({})}),/superseded/i);
 assert.equal(f.writes.some(p=>p.endsWith('/pulls')),false);
 if(point!=='pr')assert.equal(f.writes.some(p=>p.endsWith('/git/refs')),false);
});
test('publication refuses unvalidated source and missing source credentials',async()=>{
 for(const sourceApi of [undefined,async(method,path)=>path.endsWith('/git/ref/heads/main')?{object:{sha}}:{check_runs:[]}]){
  const f=publication({sha});
  await assert.rejects(runPublication(sha,f.api,{sourceApi,build:securityPackage,load:async()=>({})}));
  assert.equal(f.writes.length,0);
 }
});
test('publisher and release job timeouts leave room for polling and mutations',()=>{
 for(const file of ['publish-plugins.yaml','release.yml']){
  const workflow=readFileSync(new URL('../../.github/workflows/'+file,import.meta.url),'utf8');
  assert.ok(Number(workflow.match(/timeout-minutes: (\d+)/)[1])>=35);
 }
 const workflow=readFileSync(new URL('../../.github/workflows/publish-plugins.yaml',import.meta.url),'utf8');
 assert.match(workflow.slice(workflow.indexOf('- name: Build package')),/GITHUB_TOKEN: /);
 assert.ok(Number(workflow.match(/timeout-minutes: (\d+)/)[1])>=55,'publisher needs room for 25-minute source and publication waits plus API work');
});
