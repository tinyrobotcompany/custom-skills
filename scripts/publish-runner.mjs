import { readdirSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSecurityPlugin,buildPlugin } from './build-security-plugin.mjs';
import {readPackage,contentContract} from './plugin-content.mjs';
export {readPackage} from './plugin-content.mjs';
import { prepareUpdate,publishUpdate } from './marketplace-publish.mjs';
import { githubApi, requireValidatedMain } from './github-api.mjs';
const publicationWaitMs=25*60_000;

export async function loadExisting(api,baseSha='main',packageName) {
  // The Trees API takes a tree SHA: resolve destination main's commit to its tree first.
  const treeSha=(await api('GET',`/repos/tinyrobotcompany/plugins/git/commits/${baseSha}`)).tree.sha;
  const tree=await api('GET',`/repos/tinyrobotcompany/plugins/git/trees/${treeSha}?recursive=1`);
  if(tree.truncated)throw Error('Destination tree is truncated');
  const result={};
  for(const entry of tree.tree) {
    const name=entry.path.split('/')[1];
    const managed=Object.hasOwn(contentContract.bundles,name)&&entry.path.startsWith('plugins/')&&(packageName===undefined||name===packageName);
    if(entry.type!=='blob'||!(managed||['.claude-plugin/marketplace.json','.agents/plugins/marketplace.json'].includes(entry.path)))continue;
    const blob=await api('GET',`/repos/tinyrobotcompany/plugins/git/blobs/${entry.sha}`);
    result[entry.path]=Buffer.from(blob.content,'base64').toString('utf8');
  }
  return result;
}
export async function runPublication(sha,api,deps={}) {
  const build=deps.build??(()=>readPackage(join(buildSecurityPlugin(),'security-and-compliance')));
  const files=build();
  const name=JSON.parse(files['plugin.json']).name;
  const baseSha=(await api('GET','/repos/tinyrobotcompany/plugins/git/ref/heads/main')).object.sha;
  const current=await (deps.load??loadExisting)(api,baseSha,name);
  const plan=prepareUpdate(files,sha,current);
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

export async function waitForPublicationMerge(url,api,options={}){
 const match=/^https:\/\/github\.com\/tinyrobotcompany\/plugins\/pull\/([1-9]\d*)$/.exec(url);
 if(!match)throw Error('Unexpected publication URL');
 const deadline=options.deadline??Date.now()+publicationWaitMs;
 const sleep=options.sleep??(ms=>new Promise(resolve=>setTimeout(resolve,ms)));
 while(Date.now()<deadline){
  if(options.validateSource)await options.validateSource();
  const pr=await api('GET',`/repos/tinyrobotcompany/plugins/pulls/${match[1]}`);
  if(pr.merged===true)return;
  if(pr.state==='closed')throw Error('Publication closed without merging: '+url);
  await sleep(10_000);
 }
 throw Error('Timed out waiting for required checks and auto-merge: '+url);
}

export async function runPublications(sha,api,deps={}){
 const packages=(deps.packages??(()=>readdirSync(new URL('../plugins/',import.meta.url),{withFileTypes:true})
  .filter(entry=>entry.isDirectory()).map(entry=>readPackage(join(buildPlugin(entry.name),entry.name)))))();
 const load=deps.load??loadExisting;
 const baseSha=(await api('GET','/repos/tinyrobotcompany/plugins/git/ref/heads/main')).object.sha;
 const current=await load(api,baseSha);
 // Validate all packages and review sizes before publishing any of them.
 const changed=packages.filter(files=>prepareUpdate(files,sha,current)!==null);
 const results=[];
 const deadline=Date.now()+publicationWaitMs;
 for(const files of changed){
  if(Date.now()>=deadline)throw Error('Publication batch timed out before opening the next PR');
  // Re-read destination main after each merge so catalog updates cannot overwrite one another.
  const result=await runPublication(sha,api,{...deps,build:()=>files});
  if(result==='Package unchanged')continue;
  results.push(result);
  await (deps.waitForMerge??waitForPublicationMerge)(result,api,{deadline,validateSource:()=>requireValidatedMain(deps.sourceApi,sha)});
 }
 return results;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  if(process.env.GITHUB_REPOSITORY!=='tinyrobotcompany/custom-skills'||process.env.GITHUB_REF!=='refs/heads/main')throw Error('Publishing is restricted to custom-skills main');
  console.log(await runPublications(process.env.GITHUB_SHA,githubApi(process.env.PLUGIN_PUBLISH_TOKEN),{sourceApi:githubApi(process.env.GITHUB_TOKEN)}));
}
