import {mkdirSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {join,dirname,resolve} from 'node:path';
import {spawnSync} from 'node:child_process';

// Measure a real, complete diff locally before requesting a paid destination review.
export function publicationDiffSize(files,existing){
 const artifacts=resolve('.artifacts');mkdirSync(artifacts,{recursive:true});
 const root=mkdtempSync(join(artifacts,'publication-diff-'));
 try{
  for(const side of ['a','b'])mkdirSync(join(root,side));
  for(const [path,next] of Object.entries(files)){
   if(!/^(?:plugins\/[a-z0-9-]+\/|\.changeset\/|\.claude-plugin\/|\.agents\/plugins\/)/.test(path)||path.split('/').some(part=>part==='..'||part===''))throw Error('Unsafe publication path');
   for(const [side,content] of [['a',existing[path]],['b',next]]){
    if(content===undefined||content===null)continue;
    const target=join(root,side,path);mkdirSync(dirname(target),{recursive:true});writeFileSync(target,content);
   }
  }
  const result=spawnSync('git',['diff','--no-index','--no-ext-diff','--no-textconv','--','a','b'],{cwd:root,encoding:'utf8',maxBuffer:2_000_000});
  if(result.error||![0,1].includes(result.status))throw Error('Cannot measure publication diff: '+(result.error?.message??result.stderr));
  return result.stdout.length;
 }finally{rmSync(root,{recursive:true,force:true});}
}
