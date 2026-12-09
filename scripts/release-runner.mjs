import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { releasePlan } from './repository-checks.mjs';
import { githubApi, requireValidatedMain } from './github-api.mjs';

export async function releaseRepository({sha,repository,api,git=(...args)=>execFileSync('git',args,{encoding:'utf8'}).trim()}) {
 if(!['plugins','custom-skills'].includes(repository)||!/^[a-f0-9]{40}$/.test(sha)||git('rev-parse','HEAD')!==sha)throw Error('Release checkout does not match the validated commit');
 const tags=git('tag','--merged',sha,'--list','v[0-9]*','--sort=-version:refname').split('\n').filter(t=>/^v\d+\.\d+\.\d+$/.test(t));
 const current=tags.find(tag=>git('rev-list','-n','1',tag)===sha);
 const previous=tags.find(tag=>tag!==current);
 const paths=(previous?git('diff','--name-only','--diff-filter=AM',previous,sha,'--','.changeset/'):git('ls-tree','-r','--name-only',sha,'.changeset/')).split('\n').filter(p=>/^\.changeset\/[^/]+\.md$/.test(p)&&p!=='.changeset/README.md');
 const plan=releasePlan(previous,paths.map(path=>git('show',`${sha}:${path}`)),current,repository);
 if(!plan)return 'No pending changesets';
 const root=`/repos/tinyrobotcompany/${repository}`;
 const tag=await api('GET',`${root}/git/ref/tags/${plan.tag}`,undefined,true);
 if(tag){
  const target=tag.object.type==='tag'?(await api('GET',`${root}/git/tags/${tag.object.sha}`)).object.sha:tag.object.sha;
  if(target!==sha)throw Error('Release tag already points to a different commit');
 }else {
  await requireValidatedMain(api,sha,repository);
  await api('POST',root+'/git/refs',{ref:`refs/tags/${plan.tag}`,sha});
 }
 const existing=await api('GET',`${root}/releases/tags/${plan.tag}`,undefined,true);
 if(existing)return existing.html_url;
 await requireValidatedMain(api,sha,repository);
 const release=await api('POST',root+'/releases',{tag_name:plan.tag,target_commitish:sha,name:plan.tag,body:plan.notes,draft:false,prerelease:false});
 return release.html_url;
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 console.log(await releaseRepository({sha:process.env.SOURCE_SHA,repository:process.env.GITHUB_REPOSITORY?.split('/')[1],api:githubApi(process.env.GITHUB_TOKEN)}));
}
