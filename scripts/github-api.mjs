import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export function githubApi(token, request=fetch) {
  if(!token)throw Error('GitHub token is required');
  return async(method,path,body,optional=false)=>{
    if(path!=='/graphql'&&!path.startsWith('/repos/tinyrobotcompany/'))throw Error('Unexpected GitHub API path');
    const response=await request('https://api.github.com'+path,{method,redirect:'error',signal:AbortSignal.timeout(30000),headers:{Authorization:`Bearer ${token}`,Accept:'application/vnd.github+json','Content-Type':'application/json','X-GitHub-Api-Version':'2022-11-28'},...(body===undefined?{}:{body:JSON.stringify(body)})});
    if(optional&&response.status===404)return null;
    if(!response.ok)throw Error(`GitHub request failed: ${response.status} ${method} ${path}`);
    return response.status===204?null:response.json();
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
