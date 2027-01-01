import {readdirSync,readFileSync,existsSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../..',import.meta.url));
function manifestEntries(prefix) {
  const directory=join(root,'docs/evaluations');
  if(!existsSync(directory))return [];
  return readdirSync(directory).filter(name=>name.startsWith(prefix)&&name.endsWith('.json'))
    .flatMap(name=>JSON.parse(readFileSync(join(directory,name),'utf8')).entries);
}
export function studyEntries() {return manifestEntries('catalog-cases-');}
export function pilotEntries() {return manifestEntries('pilot-cases-');}
export function round4Entries() {return manifestEntries('round4-cases-');}
export const designReviewCases = ['alternate-caller','approval-boundary','existing-guard'];
export function expectedLibraryCount() {return 15+designReviewCases.length+[...studyEntries(),...pilotEntries(),...round4Entries()].reduce((sum,entry)=>sum+entry.cases.length,0);}
