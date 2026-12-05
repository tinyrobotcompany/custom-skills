import assert from 'node:assert/strict';
import { test } from 'node:test';
import { releaseRepository } from '../release-runner.mjs';
const sha='a'.repeat(40);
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
 const api=async(method,path,body)=>{calls.push({method,path,body});if(method==='GET')return existing?(path.includes('/git/ref/')?{object:{sha,type:'commit'}}:{html_url:'release-url'}):null;return {html_url:'release-url'};};
 return {calls,git,api};
}
test('publishes notes for all changesets and tags the exact validated SHA',async()=>{
 const f=fixture();assert.equal(await releaseRepository({sha,repository:'plugins',...f}),'release-url');
 const tag=f.calls.find(c=>c.path.endsWith('/git/refs'));assert.equal(tag.body.sha,sha);assert.equal(tag.body.ref,'refs/tags/v0.1.0');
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
  if(method==='GET')return path.includes('/git/ref/')?{object:{sha,type:'commit'}}:null;
  posts.push({path,body});return {html_url:'recovered-release'};
 };
 assert.equal(await releaseRepository({sha,repository:'plugins',git:f.git,api}),'recovered-release');
 assert.equal(posts.length,1);assert.match(posts[0].path,/\/releases$/);
 assert.equal(posts[0].body.tag_name,'v0.1.0');assert.match(posts[0].body.body,/Fix package/);assert.match(posts[0].body.body,/Add package/);
});
