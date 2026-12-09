import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { githubApi } from './github-api.mjs';

// GitHub Actions' app ID. Binding each check to it stops other apps or statuses spoofing it.
const GITHUB_ACTIONS=15368;
const CHECKS=['Branch Name','PR Title (Conventional Commits)','CI Required','Security Audit Required','Codex Review'];

// The only ruleset this privileged applier will send. Changing protection needs a reviewed
// change here and in .github/required-checks.json; any drift in the JSON alone is refused.
export const EXPECTED_RULESET={
 name:'Repository delivery',target:'branch',enforcement:'active',bypass_actors:[],
 conditions:{ref_name:{include:['refs/heads/main'],exclude:[]}},
 rules:[
  {type:'deletion'},
  {type:'non_fast_forward'},
  {type:'pull_request',parameters:{required_approving_review_count:0,dismiss_stale_reviews_on_push:true,require_code_owner_review:false,require_last_push_approval:false,required_review_thread_resolution:true}},
  {type:'required_status_checks',parameters:{strict_required_status_checks_policy:true,do_not_enforce_on_create:false,required_status_checks:CHECKS.map(context=>({context,integration_id:GITHUB_ACTIONS}))}}
 ]
};

const canonical=value=>Array.isArray(value)?`[${value.map(canonical).join(',')}]`
 :value&&typeof value==='object'?`{${Object.keys(value).sort().map(k=>`${JSON.stringify(k)}:${canonical(value[k])}`).join(',')}}`
 :JSON.stringify(value);

export async function ensureRuleset(api,repository,spec) {
 if(!['plugins','custom-skills'].includes(repository))throw Error('Ruleset may only be applied to plugins or custom-skills');
 if(canonical(spec)!==canonical(EXPECTED_RULESET))throw Error('Ruleset spec differs from the approved ruleset: five strict checks bound to GitHub Actions, no bypasses, required pull requests with stale-review dismissal and thread resolution, no deletion or force-push on main');
 const root=`/repos/tinyrobotcompany/${repository}/rulesets`;
 const existing=(await api('GET',root)).find(r=>r.name===spec.name);
 return api(existing?'PUT':'POST',existing?`${root}/${existing.id}`:root,spec);
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
 await ensureRuleset(githubApi(process.env.REPO_ADMIN_TOKEN),process.env.GITHUB_REPOSITORY?.split('/')[1],JSON.parse(readFileSync('.github/required-checks.json','utf8')));
 console.log('Required ruleset applied');
}
