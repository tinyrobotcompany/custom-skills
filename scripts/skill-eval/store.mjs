import {existsSync,mkdirSync,readFileSync,writeFileSync,renameSync,readdirSync,lstatSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {createHash,randomUUID} from 'node:crypto';
export const hash = value => createHash('sha256').update(value).digest('hex');
export const readJson = file => JSON.parse(readFileSync(file,'utf8'));
export function writeAtomic(file, value) {
  mkdirSync(dirname(file),{recursive:true});
  const temporary = `${file}.${randomUUID()}.tmp`;
  writeFileSync(temporary,value,{flag:'wx',mode:0o600});
  renameSync(temporary,file);
}
export async function checkpoint(file, action) {
  if (existsSync(file)) return readJson(file);
  const value = await action();
  writeAtomic(file,JSON.stringify(value,null,2)+'\n');
  return value;
}
export function skillDigest(directory) {
  const files=[];
  function visit(relative) {
    for (const name of readdirSync(join(directory,relative)).sort()) {
      const path=join(relative,name), full=join(directory,path), stat=lstatSync(full);
      if (stat.isSymbolicLink()) throw Error('Skill snapshot must not contain symbolic links: '+full);
      if (stat.isDirectory()) visit(path);
      else if (stat.isFile()) files.push([path,hash(readFileSync(full))]);
    }
  }
  visit('');
  return hash(JSON.stringify(files));
}
