import {readFileSync,readdirSync,lstatSync} from 'node:fs';
import {join} from 'node:path';

export const contentContract=JSON.parse(readFileSync(new URL('./plugin-content.json',import.meta.url),'utf8'));
export function pluginSkills(name,version){
 if(!Object.hasOwn(contentContract.bundles,name))throw Error('Unexpected plugin identity');
 const skills=contentContract.bundles[name];
 if(name==='azure-architecture-and-assurance'&&/^0\.1\./.test(version))return skills.filter(skill=>!['azure-security-best-practices','azure-well-architected-framework','assurance-engineering'].includes(skill));
 if(name==='engineering-delivery'&&/^0\.1\./.test(version))return skills.filter(skill=>!['clean-code','test-driven-development'].includes(skill));
 return [...skills];
}
export function validatePluginSkills(files,name,version){
 const required=pluginSkills(name,version).flatMap(skill=>contentContract.assets[skill].map(path=>`skills/${skill}/${path}`));
 for(const path of required)if(!files[path]?.trim())throw Error('Missing skill or reference: '+path);
 const allowed=new Set(required);
 for(const path of Object.keys(files))if(path.startsWith('skills/')&&!allowed.has(path))throw Error('Unmanaged package path: '+path);
}
export function readPackage(directory,prefix=''){
 if(lstatSync(directory).isSymbolicLink())throw Error('Package symlinks are forbidden');
 const files={};
 for(const entry of readdirSync(directory,{withFileTypes:true})){
  const path=join(directory,entry.name),relative=prefix+entry.name;
  if(lstatSync(path).isSymbolicLink())throw Error('Package symlinks are forbidden');
  if(entry.isDirectory())Object.assign(files,readPackage(path,relative+'/'));
  else if(entry.isFile())files[relative]=readFileSync(path,'utf8');
  else throw Error('Unsupported package file: '+relative);
 }
 return files;
}
