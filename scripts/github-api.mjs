import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// GraphQL is a single endpoint with global node IDs, so the client allows exactly two operations:
// looking up a pull request by number in tinyrobotcompany/plugins (owner and name fixed in the
// query text), and enabling auto-merge, pinned to a full commit SHA, only on a pull request ID that
// this client instance obtained from that lookup.
export const PLUGINS_PR_QUERY='query($number:Int!){repository(owner:"tinyrobotcompany",name:"plugins"){pullRequest(number:$number){id}}}';
export const AUTO_MERGE_MUTATION='mutation($id:ID!,$head:GitObjectID!){enablePullRequestAutoMerge(input:{pullRequestId:$id,expectedHeadOid:$head,mergeMethod:SQUASH}){pullRequest{autoMergeRequest{enabledAt}}}}';
const exactKeys=(value,keys)=>value&&typeof value==='object'&&Object.keys(value).sort().join()===keys.join();
const isLookup=body=>exactKeys(body,['query','variables'])&&body.query===PLUGINS_PR_QUERY&&exactKeys(body.variables,['number'])&&Number.isSafeInteger(body.variables.number)&&body.variables.number>0;
const isAutoMerge=(body,ids)=>exactKeys(body,['query','variables'])&&body.query===AUTO_MERGE_MUTATION&&exactKeys(body.variables,['head','id'])&&ids.has(body.variables.id)&&/^[a-f0-9]{40}$/.test(body.variables.head);
export function githubApi(token, request=fetch) {
  if(!token)throw Error('GitHub token is required');
  const pluginsPrIds=new Set();
  return async(method,path,body,optional=false)=>{
    const lookup=path==='/graphql'&&method==='POST'&&isLookup(body);
    if(path==='/graphql'){ if(!lookup&&!(method==='POST'&&isAutoMerge(body,pluginsPrIds)))throw Error('Only the plugins pull request lookup and auto-merge GraphQL operations are allowed'); }
    else if(!path.startsWith('/repos/tinyrobotcompany/'))throw Error('Unexpected GitHub API path');
    const response=await request('https://api.github.com'+path,{method,redirect:'error',signal:AbortSignal.timeout(30000),headers:{Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'},...(body===undefined?{}:{body:JSON.stringify(body)})});
    if(optional&&response.status===404)return null;
    if(!response.ok)throw Error(`GitHub request failed: ${response.status} ${method} ${path}`);
    const result=response.status===204?null:await response.json();
    const id=lookup?result?.data?.repository?.pullRequest?.id:undefined;
    if(typeof id==='string')pluginsPrIds.add(id);
    return result;
  };
}
export async function waitForChecks(api,sha,sleep=ms=>new Promise(r=>setTimeout(r,ms)),attempts=300,repository='custom-skills') {
  if(!/^[a-f0-9]{40}$/.test(sha)||!['custom-skills','plugins'].includes(repository))throw Error('Invalid source commit or repository');
  const root=`/repos/tinyrobotcompany/${repository}`;
  for(let attempt=0;attempt<attempts;attempt++) {
    if((await api('GET',root+'/git/ref/heads/main')).object.sha!==sha)return false;
    const result=await api('GET',`${root}/commits/${sha}/check-runs?filter=latest&per_page=100`);
    const checks=['CI Required','Security Audit Required'].map(name=>result.check_runs.find(c=>c.name===name&&c.app?.id===15368));
    if(checks.some(c=>c?.status==='completed'&&c.conclusion!=='success'))throw Error('Source validation failed');
    if(checks.every(c=>c?.status==='completed'&&c.conclusion==='success'))return true;
    await sleep(5000);
  }
  throw Error('Timed out waiting for source validation');
}
// Revalidate in the mutation runner; the workflow's earlier wait is not a lock.
export async function requireValidatedMain(api,sha,repository='custom-skills') {
  if(typeof api!=='function')throw Error('Source GitHub API is required');
  const ready=await waitForChecks(api,sha,async()=>{},1,repository);
  // Read main last: it can advance while check-runs are being fetched.
  if(!ready||(await api('GET',`/repos/tinyrobotcompany/${repository}/git/ref/heads/main`)).object.sha!==sha)throw Error('Superseded commit: no publication performed');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  const ready=await waitForChecks(githubApi(process.env.GITHUB_TOKEN),process.env.SOURCE_SHA,undefined,undefined,process.env.GITHUB_REPOSITORY?.split('/')[1]);
  if(!ready)throw Error('Superseded commit: no publication performed');
}
