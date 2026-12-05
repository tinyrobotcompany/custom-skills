import {validateSkills} from './security-plugin-content.mjs';
import { createHash } from 'node:crypto';

const destination = '/repos/tinyrobotcompany/plugins';
const packageRoot = 'plugins/security-and-compliance/';
const allowed = /^(?:plugin\.json|\.(?:claude|codex)-plugin\/plugin\.json|README\.md|LICENSE|skills\/[a-z0-9-]+\/(?:SKILL\.md|references\/[a-z0-9-]+\.md))$/;
const json = value => JSON.stringify(value, null, 2) + '\n';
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

export function prepareUpdate(packageFiles, sourceCommit, existing) {
  if(!/^[a-f0-9]{40}$/.test(sourceCommit)) throw Error('Invalid source commit');
  for(const path of Object.keys(packageFiles)) if(!allowed.test(path)) throw Error(`Unmanaged package path: ${path}`);
  validateSkills(packageFiles);
  const manifest=JSON.parse(packageFiles['plugin.json']);
  if(manifest.name!=='security-and-compliance')throw Error('Unexpected plugin identity');
  versionParts(manifest.version);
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
  if(!unchanged||!validProvenance)files[packageRoot+'provenance.json']=json({sourceRepository:'tinyrobotcompany/custom-skills',sourceRepositoryId:1205062519,sourceCommit,contentSha256:contentHash});
  const catalogPaths=['.claude-plugin/marketplace.json','.agents/plugins/marketplace.json'];
  for(const path of catalogPaths){
    const claude=path.startsWith('.claude-plugin');
    const catalog=existing[path]?JSON.parse(existing[path]):{name:'tinyrobot-plugins',...(claude?{owner:{name:'Tiny Robot Company'},description:'Tiny Robot Company plugins for Claude Code and Codex'}:{interface:{displayName:'Tiny Robot Company Plugins'}}),plugins:[]};
    const entry={name:manifest.name,description:manifest.description,...(claude?{source:'./plugins/security-and-compliance'}:{source:{source:'local',path:'./plugins/security-and-compliance'},policy:{installation:'AVAILABLE',authentication:'ON_INSTALL'},category:'Productivity'})};
    catalog.plugins=[...catalog.plugins.filter(p=>p.name!==manifest.name),entry];
    if(existing[path]!==json(catalog))files[path]=json(catalog);
  }
  if(!Object.keys(files).length)return null;
  files[`.changeset/security-compliance-${sourceCommit.slice(0,12)}.md`]=`---\n"plugins": patch\n---\n\nPublish Security and Compliance ${manifest.version} from custom-skills commit ${sourceCommit}. Includes ethical hacking, GDPR and EU AI Act review skills.\n`;
  return {branch:`chore/sync-plugins-${sourceCommit.slice(0,12)}`,version:manifest.version,sourceCommit,files};
}

export async function publishUpdate(plan, api) {
  const prs=await api('GET',`${destination}/pulls?state=all&head=tinyrobotcompany:${plan.branch}&base=main`);
  if(prs.length)return prs[0].html_url;
  const base=(await api('GET',`${destination}/git/ref/heads/main`)).object.sha;
  if(plan.baseSha && base!==plan.baseSha)throw Error('Destination main advanced; rebuild the update');
  const baseTree=(await api('GET',`${destination}/git/commits/${base}`)).tree.sha;
  const tree=await api('POST',`${destination}/git/trees`,{base_tree:baseTree,tree:Object.entries(plan.files).map(([path,content])=>({path,mode:'100644',type:'blob',...(content===null?{sha:null}:{content})}))});
  const existing=await api('GET',`${destination}/git/ref/heads/${plan.branch}`,undefined,true);
  if(existing){
    const commit=await api('GET',`${destination}/git/commits/${existing.object.sha}`);
    if(commit.tree.sha!==tree.sha)throw Error('Existing branch differs; refusing to overwrite it');
  }else{
    const commit=await api('POST',`${destination}/git/commits`,{message:`chore: publish security and compliance ${plan.version}`,tree:tree.sha,parents:[base]});
    await api('POST',`${destination}/git/refs`,{ref:`refs/heads/${plan.branch}`,sha:commit.sha});
  }
  const pr=await api('POST',`${destination}/pulls`,{title:`chore: publish security and compliance ${plan.version}`,head:plan.branch,base:'main',body:`Publish the tested plugin package from tinyrobotcompany/custom-skills@${plan.sourceCommit}.\n\nGenerated files include the complete skills, both host manifests, catalogs and content provenance. Source CI and security checks passed before transfer; destination checks validate this PR. No application services or credentials are bundled.\n\nManual merge approval is required. No linked issue; automated distribution update.`});
  return pr.html_url;
}
