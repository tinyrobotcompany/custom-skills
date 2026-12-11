import {readdirSync,readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../..',import.meta.url));
export function studyEntries() {
  const directory=join(root,'docs/evaluations');
  if(!existsSync(directory))return [];
  return readdirSync(directory).filter(name=>/^catalog-cases-.*\.json$/.test(name))
    .flatMap(name=>JSON.parse(readFileSync(join(directory,name),'utf8')).entries);
}
export function expectedLibraryCount() {return 11+studyEntries().reduce((sum,entry)=>sum+entry.cases.length,0);}
