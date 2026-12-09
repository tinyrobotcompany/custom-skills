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
  const bumped=version=>{const m={...JSON.parse(files['plugin.json']),version};return {...files,'plugin.json':JSON.stringify(m),'.claude-plugin/plugin.json':JSON.stringify({...m,skills:'./skills/'}),'.codex-plugin/plugin.json':JSON.stringify({...m,skills:'./skills/'})};};
  const next=prepareUpdate(bumped('0.2.0'),sha,first.files);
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
    if(path==='/graphql')return body?.query?.startsWith('query')?{data:{repository:{pullRequest:{id:'PR_'+body.variables.number}}}}:{data:{enablePullRequestAutoMerge:{pullRequest:{autoMergeRequest:{enabledAt:'now'}}}}};
    if(path.includes('/pulls?'))return [];
    if(path.endsWith('/git/ref/heads/main'))return {object:{sha:'b'.repeat(40)}};
    if(path.includes('/git/ref/heads/chore'))return null;
    if(path.endsWith('/git/commits/'+ 'b'.repeat(40)))return {tree:{sha:'tree'}};
    if(path.endsWith('/git/trees'))return {sha:'new-tree'};
    if(path.endsWith('/git/commits'))return {sha:'commit'};
    if(path.endsWith('/pulls'))return {html_url:'https://github.com/tinyrobotcompany/plugins/pull/1',head:{sha:'commit'}};
    return {};
  };
  assert.match(await publishUpdate(plan,api),/pull\/1$/);
  assert.equal(requests.some(r=>r.method==='PATCH'),false);
  assert.equal(requests.find(r=>r.path.endsWith('/git/refs')).body.ref,'refs/heads/'+plan.branch);
  // Retries reuse the existing PR only after verifying its files (see the verification tests below).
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

// Codex review (307a26f): existing publication PRs and branches are verified file by file.
import { gitBlobSha } from '../marketplace-publish.mjs';
const baseFiles={'README.md':'Marketplace','plugins/other/plugin.json':'{}'};
const applyPlan=(base,planned)=>{const out={...base};for(const [p,c] of Object.entries(planned)){if(c===null)delete out[p];else out[p]=c;}return out;};
function destination(plan,{prs=[],branch=null,headFiles=applyPlan(baseFiles,plan.files),parentFiles=baseFiles,parents=['parent'],mainSha='parent'}={}) {
 const calls=[];
 const treeOf=files=>Object.entries(files).map(([path,c])=>({path,type:'blob',sha:gitBlobSha(c)}));
 const api=async(method,path,body)=>{
  calls.push({method,path,body});
  if(path==='/graphql')return body?.query?.startsWith('query')?{data:{repository:{pullRequest:{id:'PR_'+body.variables.number}}}}:{data:{enablePullRequestAutoMerge:{pullRequest:{autoMergeRequest:{enabledAt:'now'}}}}};
  if(path.includes('/pulls?'))return prs;
  if(path.endsWith('/git/ref/heads/main'))return {object:{sha:mainSha}};
  if(path.includes('/git/ref/heads/chore'))return branch;
  if(path.includes('/git/commits/head'))return {tree:{sha:'head-tree'},parents:parents.map(sha=>({sha}))};
  if(path.includes('/git/commits/parent'))return {tree:{sha:'parent-tree'},parents:[]};
  if(path.includes('/git/trees/head-tree'))return {truncated:false,tree:treeOf(headFiles)};
  if(path.includes('/git/trees/parent-tree'))return {truncated:false,tree:treeOf(parentFiles)};
  if(path.endsWith('/git/commits/'+'b'.repeat(40)))return {tree:{sha:'base-tree'}};
  if(path.endsWith('/git/trees'))return {sha:'new-tree'};
  if(path.endsWith('/git/commits'))return {sha:'commit'};
  if(path.endsWith('/pulls'))return {html_url:'created',head:{sha:branch?branch.object.sha:'commit'}};
  return {};
 };
 return {api,calls};
}
const pr=(state,merged=false)=>({html_url:'existing',state,merged_at:merged?'2026-12-09T00:00:00Z':null,head:{sha:'head'}});
test('an existing open publication PR is reused only when its files match the plan',async()=>{
 const plan=prepareUpdate(files,sha,{});
 assert.equal(await publishUpdate(plan,destination(plan,{prs:[pr('open')]}).api),'existing');
 const planned=applyPlan(baseFiles,plan.files);
 const changed={...planned,'plugins/security-and-compliance/skills/ethical-hacking/SKILL.md':'tampered'};
 const missing={...planned};delete missing['plugins/security-and-compliance/LICENSE'];
 for(const headFiles of [changed,missing]){
  const {api,calls}=destination(plan,{prs:[pr('open')],headFiles});
  await assert.rejects(publishUpdate(plan,api),/differs|missing/i);
  assert.equal(calls.some(c=>c.method==='POST'),false);
 }
});
test('a closed or merged publication PR, or several PRs, are refused',async()=>{
 const plan=prepareUpdate(files,sha,{});
 await assert.rejects(publishUpdate(plan,destination(plan,{prs:[pr('closed')]}).api),/closed/i);
 await assert.rejects(publishUpdate(plan,destination(plan,{prs:[pr('closed',true)]}).api),/merged/i);
 await assert.rejects(publishUpdate(plan,destination(plan,{prs:[pr('open'),pr('open')]}).api),/more than one/i);
});
// Codex review (a2611de): reuse requires the existing commit to sit on the current destination main.
test('an existing branch is reused only when its files match and it sits on the current destination main',async()=>{
 const plan=prepareUpdate(files,sha,{});
 const {api,calls}=destination(plan,{branch:{object:{sha:'head'}}});
 assert.equal(await publishUpdate(plan,api),'created');
 for(const target of [{branch:{object:{sha:'head'}}},{prs:[pr('open')]}]){
  const stale=destination(plan,{...target,mainSha:'newer-main'});
  await assert.rejects(publishUpdate(plan,stale.api),/current destination main/i);
  assert.equal(stale.calls.some(c=>c.method==='POST'),false);
 }
 assert.equal(calls.some(c=>c.path.endsWith('/git/refs')),false,'the existing branch must not be recreated');
 const other=destination(plan,{branch:{object:{sha:'head'}},headFiles:{...applyPlan(baseFiles,plan.files),'plugins/security-and-compliance/README.md':'other'}});
 await assert.rejects(publishUpdate(plan,other.api),/differs/i);
});
test('the package must contain both host manifests and metadata that match the portable manifest',()=>{
 for(const path of ['plugin.json','.claude-plugin/plugin.json','.codex-plugin/plugin.json','README.md','LICENSE']){
  const incomplete={...files};delete incomplete[path];
  assert.throws(()=>prepareUpdate(incomplete,sha,{}),/missing|manifest|identity/i,path);
 }
 const manifest=JSON.parse(files['plugin.json']);
 for(const change of [{version:'9.9.9'},{name:'other'},{description:'other'},{skills:'./elsewhere/'}]){
  for(const host of ['claude','codex']){
   const path=`.${host}-plugin/plugin.json`;
   assert.throws(()=>prepareUpdate({...files,[path]:JSON.stringify({...manifest,skills:'./skills/',...change})},sha,{}),/manifest/i,`${host} ${JSON.stringify(change)}`);
  }
 }
});

test('an existing publication with extra unplanned changes is refused',async()=>{
 const plan=prepareUpdate(files,sha,{});
 const planned=applyPlan(baseFiles,plan.files);
 const extraFile={...planned,'.github/workflows/evil.yml':'run: steal'};
 const editedOther={...planned,'plugins/other/plugin.json':'{"tampered":true}'};
 const deletedOther={...planned};delete deletedOther['README.md'];
 for(const headFiles of [extraFile,editedOther,deletedOther]){
  for(const target of [{prs:[pr('open')]},{branch:{object:{sha:'head'}}}]){
   const {api,calls}=destination(plan,{...target,headFiles});
   await assert.rejects(publishUpdate(plan,api),/unplanned|differs/i);
   assert.equal(calls.some(c=>c.method==='POST'),false,'nothing may be created for a tampered publication');
  }
 }
});
test('an existing publication must be one commit on top of destination main',async()=>{
 const plan=prepareUpdate(files,sha,{});
 for(const options of [{parents:['parent','second']},{mainSha:'newer-main'},{parents:[]}]){
  await assert.rejects(publishUpdate(plan,destination(plan,{prs:[pr('open')],...options}).api),/commit|main/i);
 }
});
test('the opened PR must point at the exact commit that was verified or created',async()=>{
 const plan=prepareUpdate(files,sha,{});
 for(const target of [{},{branch:{object:{sha:'head'}}}]){
  const {api}=destination(plan,target);
  const raced=async(method,path,body)=>method==='POST'&&path.endsWith('/pulls')?{html_url:'created',head:{sha:'someone-else'}}:api(method,path,body);
  await assert.rejects(publishUpdate(plan,raced),/head/i);
 }
});

// Simon (2026-12-09): a publication merges itself once the plugins repository's required checks pass.
const autoMergeCalls=calls=>calls.filter(c=>c.method==='POST'&&c.path==='/graphql'&&/enablePullRequestAutoMerge/.test(c.body.query));
const enabled={data:{enablePullRequestAutoMerge:{pullRequest:{autoMergeRequest:{enabledAt:'2026-12-09T00:00:00Z'}}}}};
const withGraphql=(api,calls,reply=()=>enabled)=>async(method,path,body)=>{
 if(path==='/graphql'){calls.push({method,path,body});return body.query.startsWith('query')?{data:{repository:{pullRequest:{id:'PR_'+body.variables.number}}}}:reply(body);}
 if(method==='POST'&&path.endsWith('/pulls'))return {...await api(method,path,body),number:12,node_id:'PR_new'};
 return api(method,path,body);
};
test('a new publication PR gets auto-merge pinned to the commit that was created',async()=>{
 const plan=prepareUpdate(files,sha,{});const {api,calls}=destination(plan);
 assert.equal(await publishUpdate(plan,withGraphql(api,calls)),'created');
 const [request]=autoMergeCalls(calls);
 assert.match(request.body.query,/enablePullRequestAutoMerge/);
 assert.deepEqual(request.body.variables,{id:'PR_12',head:'commit'});
 const body=calls.find(c=>c.method==='POST'&&c.path.endsWith('/pulls')).body.body;
 assert.match(body,/auto-merge/i);assert.doesNotMatch(body,/Manual merge approval is required/);
});
test('a reused open publication PR gets auto-merge unless it already has it',async()=>{
 const plan=prepareUpdate(files,sha,{});
 const open={...pr('open'),number:7,node_id:'PR_open',auto_merge:null};
 let {api,calls}=destination(plan,{prs:[open]});
 assert.equal(await publishUpdate(plan,withGraphql(api,calls)),'existing');
 assert.deepEqual(autoMergeCalls(calls)[0].body.variables,{id:'PR_7',head:'head'});
 ({api,calls}=destination(plan,{prs:[{...open,auto_merge:{merge_method:'squash'}}]}));
 assert.equal(await publishUpdate(plan,withGraphql(api,calls)),'existing');
 assert.equal(autoMergeCalls(calls).length,0);
 // Codex review (e18f6ca): someone else's auto-merge with another method is not accepted.
 ({api,calls}=destination(plan,{prs:[{...open,auto_merge:{merge_method:'merge'}}]}));
 await assert.rejects(publishUpdate(plan,withGraphql(api,calls)),/existing.*merge.*squash/s);
 assert.equal(autoMergeCalls(calls).length,0);
});
test('a PR whose checks already passed is merged at the verified commit instead',async()=>{
 const plan=prepareUpdate(files,sha,{});const {api,calls}=destination(plan);
 const clean=()=>({errors:[{message:'Pull request Pull request is in clean status'}]});
 const merged=[];const wrapped=withGraphql(async(method,path,body)=>{if(method==='PUT'){merged.push({path,body});return {merged:true};}return api(method,path,body);},calls,clean);
 assert.equal(await publishUpdate(plan,wrapped),'created');
 assert.deepEqual(merged,[{path:'/repos/tinyrobotcompany/plugins/pulls/12/merge',body:{sha:'commit',merge_method:'squash'}}]);
});
test('a refused auto-merge fails the run and says how to allow it',async()=>{
 const plan=prepareUpdate(files,sha,{});const {api,calls}=destination(plan);
 const refused=()=>({errors:[{message:'Pull request Auto merge is not allowed for this repository'}]});
 await assert.rejects(publishUpdate(plan,withGraphql(api,calls,refused)),/created.*Auto merge is not allowed.*Allow auto-merge/s);
 await assert.rejects(publishUpdate(plan,withGraphql(api,[],()=>({}))),/no auto-merge request/);
});
test('auto-merge uses the ID found in the plugins repository, never the PR object node ID',async()=>{
 const plan=prepareUpdate(files,sha,{});const {api,calls}=destination(plan);
 const missing=async(method,path,body)=>path==='/graphql'&&body.query.startsWith('query')?{data:{repository:{pullRequest:null}}}:withGraphql(api,calls)(method,path,body);
 await assert.rejects(publishUpdate(plan,missing),/not found in tinyrobotcompany\/plugins/);
 assert.equal(autoMergeCalls(calls).length,0);
});
