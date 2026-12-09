import { readFileSync,readdirSync,lstatSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSecurityPlugin } from './build-security-plugin.mjs';
import { prepareUpdate,publishUpdate } from './marketplace-publish.mjs';
import { githubApi, requireValidatedMain } from './github-api.mjs';

export function readPackage(directory,prefix='') {
  const files={};
  for(const entry of readdirSync(directory,{withFileTypes:true})) {
    const path=join(directory,entry.name),relative=prefix+entry.name;
    if(lstatSync(path).isSymbolicLink())throw Error('Package symlinks are forbidden');
    if(entry.isDirectory())Object.assign(files,readPackage(path,relative+'/'));
    else files[relative]=readFileSync(path,'utf8');
  }
  return files;
}
export async function loadExisting(api,baseSha='main') {
  // The Trees API takes a tree SHA: resolve destination main's commit to its tree first.
  const treeSha=(await api('GET',`/repos/tinyrobotcompany/plugins/git/commits/${baseSha}`)).tree.sha;
  const tree=await api('GET',`/repos/tinyrobotcompany/plugins/git/trees/${treeSha}?recursive=1`);
  if(tree.truncated)throw Error('Destination tree is truncated');
  const result={};
  for(const entry of tree.tree) {
    if(entry.type!=='blob'||!(/^(plugins\/security-and-compliance\/|\.claude-plugin\/marketplace\.json$|\.agents\/plugins\/marketplace\.json$)/.test(entry.path)))continue;
    const blob=await api('GET',`/repos/tinyrobotcompany/plugins/git/blobs/${entry.sha}`);
    result[entry.path]=Buffer.from(blob.content,'base64').toString('utf8');
  }
  return result;
}
export async function runPublication(sha,api,deps={}) {
  const build=deps.build??(()=>readPackage(join(buildSecurityPlugin(),'security-and-compliance')));
  const baseSha=(await api('GET','/repos/tinyrobotcompany/plugins/git/ref/heads/main')).object.sha;
  const current=await (deps.load??loadExisting)(api,baseSha);
  const plan=prepareUpdate(build(),sha,current);
  if(!plan)return 'Package unchanged';
  const validateSource=()=>requireValidatedMain(deps.sourceApi,sha);
  await validateSource();
  const guardedApi=async(method,path,...args)=>{
    // Every write that could publish (branch, PR, auto-merge, merge) needs a still-current source.
    if((method==='POST'&&(path.endsWith('/git/refs')||path.endsWith('/pulls')||path==='/graphql'))||(method==='PUT'&&path.endsWith('/merge')))await validateSource();
    return api(method,path,...args);
  };
  return (deps.publish??publishUpdate)({...plan,baseSha},guardedApi);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  if(process.env.GITHUB_REPOSITORY!=='tinyrobotcompany/custom-skills'||process.env.GITHUB_REF!=='refs/heads/main')throw Error('Publishing is restricted to custom-skills main');
  console.log(await runPublication(process.env.GITHUB_SHA,githubApi(process.env.PLUGIN_PUBLISH_TOKEN),{sourceApi:githubApi(process.env.GITHUB_TOKEN)}));
}
