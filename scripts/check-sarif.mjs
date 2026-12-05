import { readFileSync,readdirSync } from 'node:fs';
import { join,resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
export function checkSarif(report) {
 if(!Array.isArray(report.runs)||!report.runs.length)throw Error('Missing SARIF runs');
 for(const run of report.runs)for(const finding of run.results??[]) {
  const rules=run.tool?.driver?.rules??[];
  const rule=rules.find(r=>r.id===finding.ruleId)??rules[finding.ruleIndex];
  const severity=Number(rule?.properties?.['security-severity']??0);
  if(severity>=7||finding.level==='error')throw Error(`High severity CodeQL finding: ${finding.ruleId}`);
 }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 const directory=process.argv[2];const reports=readdirSync(directory).filter(n=>n.endsWith('.sarif'));
 if(!reports.length)throw Error('No SARIF files produced');
 for(const name of reports)checkSarif(JSON.parse(readFileSync(join(directory,name),'utf8')));
}
