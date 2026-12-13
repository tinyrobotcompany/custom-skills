import {validatePluginSkills,pluginSkills} from './plugin-content.mjs';
import {publicationDiffSize} from './publication-diff.mjs';
import { createHash } from 'node:crypto';
import { AUTO_MERGE_MUTATION, PLUGINS_PR_QUERY } from './github-api.mjs';

const destination = '/repos/tinyrobotcompany/plugins';
const allowed = /^(?:plugin\.json|\.(?:claude|codex)-plugin\/plugin\.json|README\.md|LICENSE|skills\/[a-z0-9-]+\/(?:SKILL\.md|references\/[a-z0-9-]+\.md|agents\/openai\.yaml))$/;
const json = value => JSON.stringify(value, null, 2) + '\n';
// Git's blob object ID for a file, so destination contents can be verified without downloading them.
export const gitBlobSha = content => { const body=Buffer.from(content,'utf8'); return createHash('sha1').update(`blob ${body.length}\0`).update(body).digest('hex'); };
const digest = files => createHash('sha256').update(json(Object.fromEntries(Object.entries(files).sort(([a],[b])=>a.localeCompare(b))))).digest('hex');

function versionParts(version) {
  if (!/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(version)) throw Error('Expected a stable semantic version');
  return version.split('.').map(Number);
}
function newer(next, previous) {
  const a=versionParts(next), b=versionParts(previous);
  for(let i=0;i<3;i++) if(a[i]!==b[i])return a[i]>b[i];
  return false;
}

const requiredFiles=['plugin.json','.claude-plugin/plugin.json','.codex-plugin/plugin.json','README.md','LICENSE'];
// The package must be installable in both hosts: every required file is present and both
// host manifests describe the same plugin as the portable manifest.
function validatePackageContract(packageFiles) {
  for(const path of requiredFiles)if(!packageFiles[path]?.trim())throw Error(`Package is missing required file: ${path}`);
  const manifest=JSON.parse(packageFiles['plugin.json']);
  pluginSkills(manifest.name,manifest.version);
  for(const host of ['claude','codex']){
    const native=JSON.parse(packageFiles[`.${host}-plugin/plugin.json`]);
    for(const field of ['name','version','description'])if(native[field]!==manifest[field])throw Error(`The ${host} manifest ${field} does not match plugin.json`);
    if(native.skills!=='./skills/')throw Error(`The ${host} manifest must load skills from ./skills/`);
  }
  return manifest;
}

export function prepareUpdate(packageFiles, sourceCommit, existing) {
  if(!/^[a-f0-9]{40}$/.test(sourceCommit)) throw Error('Invalid source commit');
  for(const path of Object.keys(packageFiles)) if(!allowed.test(path)) throw Error(`Unmanaged package path: ${path}`);
  const manifest=validatePackageContract(packageFiles);
  versionParts(manifest.version);
  validatePluginSkills(packageFiles,manifest.name,manifest.version);
  const packageRoot=`plugins/${manifest.name}/`;
  const current=Object.fromEntries(Object.entries(existing).filter(([p])=>p.startsWith(packageRoot)&&!p.endsWith('/provenance.json')).map(([p,c])=>[p.slice(packageRoot.length),c]));
  const contentHash=digest(packageFiles);
  const unchanged=Object.keys(current).length>0 && digest(current)===contentHash;
  if(!unchanged&&current['plugin.json']&&!newer(manifest.version,JSON.parse(current['plugin.json']).version))throw Error('Changed plugin content requires a greater version');
  const files=unchanged?{}:Object.fromEntries(Object.entries(packageFiles).map(([p,c])=>[packageRoot+p,c]));
  // Only delete obsolete files owned by this plugin; leave all other packages alone.
  if(!unchanged)for(const path of Object.keys(existing))if(path.startsWith(packageRoot)&&!(path in files))files[path]=null;
  let priorProvenance;
  try { priorProvenance=JSON.parse(existing[packageRoot+'provenance.json']??'null'); } catch { priorProvenance=null; }
  const validProvenance=priorProvenance?.sourceRepository==='tinyrobotcompany/custom-skills'
    && priorProvenance?.sourceRepositoryId===1205062519
    && /^[a-f0-9]{40}$/.test(priorProvenance?.sourceCommit??'')
    && priorProvenance?.contentSha256===contentHash;
  const catalogPaths=['.claude-plugin/marketplace.json','.agents/plugins/marketplace.json'];
  for(const path of catalogPaths){
    const claude=path.startsWith('.claude-plugin');
    const catalog=existing[path]?JSON.parse(existing[path]):{name:'tinyrobot-plugins',...(claude?{owner:{name:'Tiny Robot Company'},description:'Tiny Robot Company plugins for Claude Code and Codex'}:{interface:{displayName:'Tiny Robot Company Plugins'}}),plugins:[]};
    const entry={name:manifest.name,description:manifest.description,...(claude?{source:`./plugins/${manifest.name}`}:{source:{source:'local',path:`./plugins/${manifest.name}`},policy:{installation:'AVAILABLE',authentication:'ON_INSTALL'},category:'Productivity'})};
    const index=catalog.plugins.findIndex(p=>p.name===manifest.name);
    if(index<0)catalog.plugins.push(entry);else catalog.plugins[index]=entry;
    if(existing[path]!==json(catalog))files[path]=json(catalog);
  }
  // A newer source SHA alone must never create a PR or replace valid historical provenance.
  // Catalog/provenance repairs remain explicit reasons to update otherwise unchanged content.
  if(unchanged&&validProvenance&&Object.keys(files).length===0)return null;
  if(!unchanged||!validProvenance)files[packageRoot+'provenance.json']=json({sourceRepository:'tinyrobotcompany/custom-skills',sourceRepositoryId:1205062519,sourceCommit,contentSha256:contentHash});
  const legacy=manifest.name==='security-and-compliance';
  const label=legacy?'Security and Compliance':manifest.name;
  files[`.changeset/${legacy?'security-compliance':manifest.name}-${sourceCommit.slice(0,12)}.md`]=`---\n"plugins": patch\n---\n\nPublish ${label} ${manifest.version} from custom-skills commit ${sourceCommit}. ${manifest.description}\n`;
  const diffSize=publicationDiffSize(files,existing);
  if(diffSize>110000)throw Error(`Publication review diff exceeds the 110000-character safety limit (${diffSize}); split the source release`);
  return {branch:`chore/sync-${legacy?'plugins':manifest.name}-${sourceCommit.slice(0,12)}`,name:manifest.name,version:manifest.version,sourceCommit,files,diffSize};
}

async function blobsAt(api, treeSha) {
  const tree=await api('GET',`${destination}/git/trees/${treeSha}?recursive=1`);
  if(tree.truncated)throw Error('Existing publication tree is truncated; cannot verify it');
  return new Map(tree.tree.filter(entry=>entry.type==='blob').map(entry=>[entry.path,entry.sha]));
}

// Fail closed unless the commit is exactly what this publisher would create now: one commit
// whose parent is the current destination main and whose changes are precisely the planned
// files and deletions.
async function verifyPlannedFiles(api, commitSha, files, mainSha) {
  const commit=await api('GET',`${destination}/git/commits/${commitSha}`);
  if(commit.parents?.length!==1)throw Error('Existing publication must be a single commit on top of the current destination main');
  const parentSha=commit.parents[0].sha;
  if(parentSha!==mainSha)throw Error('Existing publication is not based on the current destination main; close it and publish again');
  const parent=await api('GET',`${destination}/git/commits/${parentSha}`);
  const [head,base]=await Promise.all([blobsAt(api,commit.tree.sha),blobsAt(api,parent.tree.sha)]);
  for(const [path,content] of Object.entries(files)){
    if(content===null){ if(head.has(path))throw Error(`Existing publication differs from the plan: ${path} should be deleted`); continue; }
    if(!head.has(path))throw Error(`Existing publication is missing ${path}`);
    if(head.get(path)!==gitBlobSha(content))throw Error(`Existing publication differs from the plan: ${path}`);
  }
  for(const path of new Set([...head.keys(),...base.keys()])){
    if(head.get(path)!==base.get(path)&&!(path in files))throw Error(`Existing publication contains an unplanned change: ${path}`);
  }
}

// The publication merges itself once every required check of the plugins repository passes.
// Auto-merge is pinned to the verified commit, so a later push to the branch cannot ride along.
async function enableAutoMerge(api, pr, headSha) {
  if(pr.auto_merge){
    // Only an auto-merge that matches what this publisher would set is accepted.
    if(pr.auto_merge.merge_method!=='squash')throw Error(`The existing auto-merge on ${pr.html_url} uses ${pr.auto_merge.merge_method}, not squash; resolve it manually`);
    return;
  }
  // Resolve the ID inside tinyrobotcompany/plugins rather than trusting the PR object's node ID.
  const found=await api('POST','/graphql',{query:PLUGINS_PR_QUERY,variables:{number:pr.number}});
  const id=found?.data?.repository?.pullRequest?.id;
  if(typeof id!=='string')throw Error(`Pull request ${pr.html_url} was not found in tinyrobotcompany/plugins; auto-merge not enabled`);
  const result=await api('POST','/graphql',{query:AUTO_MERGE_MUTATION,variables:{id,head:headSha}});
  if(result?.data?.enablePullRequestAutoMerge?.pullRequest?.autoMergeRequest)return;
  const message=(result?.errors??[]).map(error=>error.message).join('; ')||'no auto-merge request was created';
  // GitHub refuses auto-merge when the PR can already merge: merge it now, at the verified commit.
  if(/clean status/i.test(message)){ await api('PUT',`${destination}/pulls/${pr.number}/merge`,{sha:headSha,merge_method:'squash'}); return; }
  const hint=/not allowed/i.test(message)?' Turn on "Allow auto-merge" in the tinyrobotcompany/plugins settings.':'';
  throw Error(`Could not enable auto-merge on ${pr.html_url}: ${message}.${hint} Until then the PR waits for a manual merge.`);
}

export async function publishUpdate(plan, api) {
  const prs=await api('GET',`${destination}/pulls?state=all&head=tinyrobotcompany:${plan.branch}&base=main`);
  if(prs.length>1)throw Error('More than one publication PR exists for this source commit; resolve them manually');
  const base=(await api('GET',`${destination}/git/ref/heads/main`)).object.sha;
  if(plan.baseSha && base!==plan.baseSha)throw Error('Destination main advanced; rebuild the update');
  if(prs.length){
    const [pr]=prs;
    if(pr.merged_at)throw Error('The publication PR for this source commit was already merged, but destination main no longer matches it; resolve it manually');
    if(pr.state==='closed')throw Error('The publication PR for this source commit was closed without merging; refusing to republish it');
    await verifyPlannedFiles(api,pr.head.sha,plan.files,base);
    await enableAutoMerge(api,pr,pr.head.sha);
    return pr.html_url;
  }
  const existing=await api('GET',`${destination}/git/ref/heads/${plan.branch}`,undefined,true);
  let headSha;
  if(existing){
    headSha=existing.object.sha;
    // Reuse a branch from an interrupted run only if it holds exactly the planned files.
    try { await verifyPlannedFiles(api,existing.object.sha,plan.files,base); }
    catch(error){ throw Error(`Existing branch differs; refusing to overwrite it. ${error.message}`); }
  }else{
    const baseTree=(await api('GET',`${destination}/git/commits/${base}`)).tree.sha;
    const tree=await api('POST',`${destination}/git/trees`,{base_tree:baseTree,tree:Object.entries(plan.files).map(([path,content])=>({path,mode:'100644',type:'blob',...(content===null?{sha:null}:{content})}))});
    const commit=await api('POST',`${destination}/git/commits`,{message:`chore: publish ${plan.name??'security-and-compliance'} ${plan.version}`,tree:tree.sha,parents:[base]});
    await api('POST',`${destination}/git/refs`,{ref:`refs/heads/${plan.branch}`,sha:commit.sha});
    headSha=commit.sha;
  }
  const pr=await api('POST',`${destination}/pulls`,{title:`chore: publish ${plan.name??'security-and-compliance'} ${plan.version}`,head:plan.branch,base:'main',body:`Publish the tested plugin package from tinyrobotcompany/custom-skills@${plan.sourceCommit}.\n\nGenerated files include the complete skills, both host manifests, catalogs and content provenance. Source CI and security checks passed before transfer; destination checks validate this PR. No application services or credentials are bundled.\n\nGitHub auto-merge is enabled: this PR merges itself (squash) once every required check passes. A failing check leaves it open for a human to resolve. No linked issue; automated distribution update.`});
  // The branch could change between verification and PR creation; the PR must show what was checked.
  if(pr.head?.sha!==headSha)throw Error(`Publication PR head changed after verification; review ${pr.html_url} manually`);
  await enableAutoMerge(api,pr,headSha);
  return pr.html_url;
}
