import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { githubApi } from './github-api.mjs';
export async function ensureRuleset(api,repository,spec) {
 const expected=['Branch Name','CI Required','Codex Review','PR Title (Conventional Commits)','Security Audit Required'];
 const rule=spec.rules.find(r=>r.type==='required_status_checks');
 const actual=rule?.parameters?.required_status_checks.map(c=>c.context).sort();
 if(!['plugins','custom-skills'].includes(repository)||spec.bypass_actors.length||JSON.stringify(actual)!==JSON.stringify(expected)||rule.parameters.strict_required_status_checks_policy!==true)throw Error('Ruleset must enforce five strict checks without bypasses');
 const root=`/repos/tinyrobotcompany/${repository}/rulesets`;
 const existing=(await api('GET',root)).find(r=>r.name===spec.name);
 return api(existing?'PUT':'POST',existing?`${root}/${existing.id}`:root,spec);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 await ensureRuleset(githubApi(process.env.REPO_ADMIN_TOKEN),process.env.GITHUB_REPOSITORY?.split('/')[1],JSON.parse(readFileSync('.github/required-checks.json','utf8')));
 console.log('Required ruleset applied');
}
