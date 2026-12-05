import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepareUpdate, publishUpdate } from '../marketplace-publish.mjs';
import {securityPackage} from './fixtures/security-package.mjs';
const sha = 'a'.repeat(40);
const files = securityPackage();

test('creates only managed package files, provenance and a release note', () => {
  const plan=prepareUpdate(files,sha,{});
  assert.match(plan.branch,/^chore\/sync-plugins-[a-f0-9]+$/);
  assert.equal(plan.files['plugins/security-and-compliance/skills/ethical-hacking/SKILL.md'],'# ethical-hacking');
  assert.equal(JSON.parse(plan.files['plugins/security-and-compliance/provenance.json']).sourceCommit,sha);
  assert.ok(Object.keys(plan.files).some(p=>p.startsWith('.changeset/')));
});
test('identical content produces no update even at a newer source commit', () => {
  const first=prepareUpdate(files,sha,{});
  assert.equal(prepareUpdate(files,'b'.repeat(40),first.files),null);
});
test('changed content requires a strictly greater plugin version', () => {
  const first=prepareUpdate(files,sha,{});
  assert.throws(()=>prepareUpdate({...files,'skills/ethical-hacking/SKILL.md':'changed'},sha,first.files),/version/i);
  const next=prepareUpdate({...files,'plugin.json':JSON.stringify({name:'security-and-compliance',version:'0.2.0'})},sha,first.files);
  assert.equal(next.version,'0.2.0');
});
test('rejects invalid SHAs, unsafe paths and executable package files', () => {
  assert.throws(()=>prepareUpdate(files,'main',{}),/commit/i);
  for(const path of ['../README.md','.github/workflows/evil.yml','script.sh','skills/x/.env']) {
    assert.throws(()=>prepareUpdate({...files,[path]:'x'},sha,{}),/path/i);
  }
});
test('publisher opens a PR without updating main and retries reuse the existing PR', async () => {
  const plan=prepareUpdate(files,sha,{}); const requests=[];
  const api=async(method,path,body)=>{
    requests.push({method,path,body});
    if(path.includes('/pulls?'))return [];
    if(path.endsWith('/git/ref/heads/main'))return {object:{sha:'b'.repeat(40)}};
    if(path.includes('/git/ref/heads/chore'))return null;
    if(path.endsWith('/git/commits/'+ 'b'.repeat(40)))return {tree:{sha:'tree'}};
    if(path.endsWith('/git/trees'))return {sha:'new-tree'};
    if(path.endsWith('/git/commits'))return {sha:'commit'};
    if(path.endsWith('/pulls'))return {html_url:'https://github.com/tinyrobotcompany/plugins/pull/1'};
    return {};
  };
  assert.match(await publishUpdate(plan,api),/pull\/1$/);
  assert.equal(requests.some(r=>r.method==='PATCH'),false);
  assert.equal(requests.find(r=>r.path.endsWith('/git/refs')).body.ref,'refs/heads/'+plan.branch);
  const again=await publishUpdate(plan,async()=>[{html_url:'existing'}]);
  assert.equal(again,'existing');
});
test('an existing branch with unexpected contents is not overwritten', async () => {
 const plan=prepareUpdate(files,sha,{});
 await assert.rejects(publishUpdate(plan,async(method,path)=>{
  if(path.includes('/pulls?'))return [];
  if(path.includes('/git/ref/heads/chore'))return {object:{sha:'other'}};
  if(path.includes('/git/commits/other'))return {tree:{sha:'wrong'}};
  if(path.endsWith('/git/trees'))return {sha:'expected'};
  if(path.includes('/git/ref/heads/main'))return {object:{sha:'base'}};
  if(path.endsWith('/git/commits/base'))return {tree:{sha:'base-tree'}};
  return {};
 }),/existing branch/i);
});

test('refuses publication when destination main advanced after planning',async()=>{
 const plan={...prepareUpdate(files,sha,{}),baseSha:'b'.repeat(40)};
 const calls=[];
 await assert.rejects(publishUpdate(plan,async(method,path)=>{
  calls.push(method);
  return path.includes('/pulls?')?[]:{object:{sha:'c'.repeat(40)}};
 }),/advanced/);
 assert.equal(calls.includes('POST'),false);
});

test('destination Codex catalog preserves the documented required auth timing policy',()=>{
 const plan=prepareUpdate(files,sha,{});
 const entry=JSON.parse(plan.files['.agents/plugins/marketplace.json']).plugins[0];
 assert.deepEqual(entry.policy,{installation:'AVAILABLE',authentication:'ON_INSTALL'});
 for(const path of Object.keys(plan.files))assert.doesNotMatch(path,/(?:^|\/)(?:\.?mcp\.json|\.app\.json)$/);
});

test('rejects missing skills, missing references and unexpected skill directories',()=>{
 for(const path of ['skills/ethical-hacking/SKILL.md','skills/gdpr-compliance-review/SKILL.md','skills/eu-ai-act-compliance-review/SKILL.md','skills/gdpr-compliance-review/references/sources.md']){
  const incomplete={...files};delete incomplete[path];
  assert.throws(()=>prepareUpdate(incomplete,sha,{}),/skill|reference/i);
 }
 assert.throws(()=>prepareUpdate({...files,'skills/extra/SKILL.md':'# Extra'},sha,{}),/skill/i);
});
test('repairs missing and stale catalogs without changing package version or provenance',()=>{
 const first=prepareUpdate(files,sha,{});
 for(const path of ['.claude-plugin/marketplace.json','.agents/plugins/marketplace.json']){
  for(const value of [undefined,JSON.stringify({name:'tinyrobot-plugins',plugins:[]})]){
   const existing={...first.files};if(value===undefined)delete existing[path];else existing[path]=value;
   const repair=prepareUpdate(files,'b'.repeat(40),existing);
   assert.ok(repair);assert.equal(repair.version,'0.1.0');
   assert.equal(JSON.parse(repair.files[path]).plugins[0].name,'security-and-compliance');
   assert.equal(repair.files['plugins/security-and-compliance/provenance.json'],undefined);
   assert.equal(repair.files['plugins/security-and-compliance/plugin.json'],undefined);
  }
 }
});

test('repairs missing or invalid provenance for unchanged packages but preserves valid source history',()=>{
 const first=prepareUpdate(files,sha,{});
 const path='plugins/security-and-compliance/provenance.json';
 for(const value of [undefined,'invalid json',JSON.stringify({...JSON.parse(first.files[path]),contentSha256:'wrong'}),JSON.stringify({...JSON.parse(first.files[path]),sourceRepositoryId:1})]){
  const existing={...first.files};if(value===undefined)delete existing[path];else existing[path]=value;
  const repair=prepareUpdate(files,'b'.repeat(40),existing);
  assert.ok(repair);assert.equal(JSON.parse(repair.files[path]).sourceCommit,'b'.repeat(40));
  assert.equal(JSON.parse(repair.files[path]).contentSha256,JSON.parse(first.files[path]).contentSha256);
  assert.equal(repair.files['plugins/security-and-compliance/plugin.json'],undefined);
 }
 assert.equal(prepareUpdate(files,'b'.repeat(40),first.files),null);
});
