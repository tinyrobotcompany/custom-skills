import assert from 'node:assert/strict';
import { test } from 'node:test';
import { releaseRepository } from '../release-runner.mjs';
const sha='a'.repeat(40);
const checks=()=>({check_runs:['CI Required','Security Audit Required'].map(name=>({name,app:{id:15368},status:'completed',conclusion:'success'}))});
function fixture(existing=false){
 const calls=[];
 const git=(...args)=>{
  if(args[0]==='rev-parse')return sha;
  if(args[0]==='tag')return existing?'v0.1.0\n':'';
  if(args[0]==='rev-list')return sha;
  if(args[0]==='ls-tree'||args[0]==='diff')return '.changeset/a.md\n.changeset/b.md\n';
  if(args[0]==='show')return args[1].endsWith('a.md')?'---\n"plugins": patch\n---\nFix package.':'---\n"plugins": minor\n---\nAdd package.';
  throw Error(args.join(' '));
 };
 const api=async(method,path,body)=>{calls.push({method,path,body});if(path.endsWith('/git/ref/heads/main'))return {object:{sha}};if(path.includes('/check-runs?'))return checks();if(method==='GET')return existing?(path.includes('/git/ref/')?{object:{sha,type:'commit'}}:{html_url:'release-url'}):null;return {html_url:'release-url'};};
 return {calls,git,api};
}
test('publishes notes for all changesets and tags the exact validated SHA',async()=>{
 const f=fixture();assert.equal(await releaseRepository({sha,repository:'plugins',...f}),'release-url');
 assert.equal(f.calls.some(c=>c.method==='POST'&&c.path.endsWith('/git/refs')),false);
 const request=f.calls.find(c=>c.method==='POST'&&c.path.endsWith('/releases'));assert.equal(request.body.target_commitish,sha);assert.equal(request.body.tag_name,'v0.1.0');
 const release=f.calls.find(c=>c.path.endsWith('/releases'));assert.match(release.body.body,/Fix package/);assert.match(release.body.body,/Add package/);
});
test('a publication retry does not create another tag or release',async()=>{
 const f=fixture(true);assert.equal(await releaseRepository({sha,repository:'plugins',...f}),'release-url');assert.equal(f.calls.filter(c=>c.method==='POST').length,0);
});
test('mismatched checkout and missing changesets cannot release',async()=>{
 const f=fixture();await assert.rejects(releaseRepository({sha:'b'.repeat(40),repository:'plugins',...f}),/checkout/i);
 const empty={...f,git:(...args)=>args[0]==='rev-parse'?sha:''};assert.equal(await releaseRepository({sha,repository:'plugins',...empty}),'No pending changesets');
});

test('retry after tagging but before release publication preserves complete notes',async()=>{
 const f=fixture(true);const posts=[];
 const api=async(method,path,body)=>{
  if(path.includes('/check-runs?'))return checks();
  if(method==='GET')return path.includes('/git/ref/')?{object:{sha,type:'commit'}}:null;
  posts.push({path,body});return {html_url:'recovered-release'};
 };
 assert.equal(await releaseRepository({sha,repository:'plugins',git:f.git,api}),'recovered-release');
 assert.equal(posts.length,1);assert.match(posts[0].path,/\/releases$/);
 assert.equal(posts[0].body.tag_name,'v0.1.0');assert.match(posts[0].body.body,/Fix package/);assert.match(posts[0].body.body,/Add package/);
});

const newer='b'.repeat(40);
for(const point of ['tag','release'])test('release refuses superseded source before '+point,async()=>{
 const state={sha},writes=[];
 const git=(...args)=>args[0]==='rev-parse'?sha:args[0]==='ls-tree'?'.changeset/fix.md':args[0]==='show'?'---\n"custom-skills": patch\n---\nFix release.':'';
 const api=async(method,path)=>{
  if(method==='POST'){writes.push(path);return {html_url:'release-url'};}
  if(path.includes('/git/ref/tags/')&&point==='tag')state.sha=newer;
  if(path.includes('/releases/tags/')&&point==='release')state.sha=newer;
  if(path.endsWith('/git/ref/heads/main'))return {object:{sha:state.sha}};
  if(path.includes('/check-runs?'))return checks();
  return null;
 };
 await assert.rejects(releaseRepository({sha,repository:'custom-skills',git,api}),/superseded/i);
 assert.equal(writes.some(p=>p.endsWith('/releases')),false);
 if(point==='tag')assert.equal(writes.length,0);
});

test('release failure cannot leave a separately created tag that hides pending notes',async()=>{
 const f=fixture();const writes=[];
 const api=async(method,path,body)=>{
  if(method==='POST'){
   writes.push({path,body});
   if(path.endsWith('/releases'))throw Error('Release unavailable');
  }
  return f.api(method,path,body);
 };
 await assert.rejects(releaseRepository({sha,repository:'plugins',git:f.git,api}),/Release unavailable/);
 assert.equal(writes.length,1);
 assert.ok(writes[0].path.endsWith('/releases'));
 assert.equal(writes[0].body.target_commitish,sha);
});
