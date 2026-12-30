// The planner creates the repository and PR. This reader verifies the evidence for A4.
import { createHash } from 'node:crypto';
import { isSimon } from './decisions.mjs';

const requiredChecks = ['Branch Name','PR Title (Conventional Commits)','CI Required','Security Audit Required','Codex Review'];
const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);

export function setupName(repository, supplied, refuse) {
  const name = repository.name ?? supplied;
  if (!name || !/^[a-zA-Z0-9][a-zA-Z0-9-]*\/[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(name)
    || (supplied && supplied !== name)) refuse('Confirm the project repository with --repo-name owner/repo');
  return name;
}

const choice = name => 'Confirm the GitHub repository and visibility for S8. Public makes ' + name + ' visible to everyone. This replaces any earlier visibility choice for this repository.';

const pocName='tinyrobotcompany/game-1';
const pocHead='ad6ffbbf97e00b7b03197051cf5abdeeaad82ba7';
const pocChoice='Public '+pocName+' POC #2 '+pocHead+' — accept unprotected main and no Codex Review';

function setupDecision(plan, name) {
  const q=plan.questions.findLast(q=>q.step==='S8' && q.text===choice(name));
  return q?.status==='answered' && q.source==='tab' ? q : null;
}

function visibilityOf(plan, refuse) {
  const name = setupName(plan.repository, null, refuse);
  const question=setupDecision(plan,name);
  for (const label of ['Public','Private']) {
    if (question?.answer===label+' '+name) return label.toLowerCase();
  }
  refuse('Confirm the repository and visibility in the Plan tab with setup-confirm');
}

function pause(plan,step,text,options,refuse) {
  const used=new Set(plan.questions.map(q=>q.id));
  const id=Array.from({length:99},(_,i)=>'F-'+String(i+1).padStart(2,'0')).find(id=>!used.has(id));
  if (!id) refuse('No setup question IDs left');
  plan.questions.push({id,step:'S8',text,options,proposed:null,blocking:true,status:'open',answer:null,answeredAt:null,source:null});
  step.status='waitingForSimon';
  plan.waitingFor={kind:'answers',step:'S8',approval:null,outputs:[]};
  return 'Paused. '+text+' Answer in the Plan tab.';
}

export function setupReadiness(plan,confirm,beforeCreate,github,refuse) {
  const step=plan.steps.find(s=>s.id==='S8');
  if (!plan.repository.isNew) refuse('Only for a new repository');
  if (step?.status!=='working' || plan.waitingFor) refuse('S8 must be working and not waiting');
  const name=setupName(plan.repository,null,refuse);
  if (confirm) {
    const options=['Public '+name,'Private '+name];
    if (name===pocName) options.push(pocChoice);
    return pause(plan,step,choice(name),options,refuse);
  }
  const visibility=visibilityOf(plan,refuse);
  const stop=reason=>pause(plan,step,reason,['Check again'],refuse);
  const get=(route,options)=>{try {return github(route,options);} catch {return null;}};
  const user=get('user');
  if (!isSimon(user)) return stop('Sign in to GitHub with Simon’s account.');
  const owner=name.split('/')[0];
  if (beforeCreate) {
    const personal=owner.toLowerCase()===user.login.toLowerCase();
    const account=personal ? user : get('orgs/'+owner);
    if (!personal) {
      const membership=get('user/memberships/orgs/'+owner);
      const allowed=membership?.role==='admin';
      if (account?.login?.toLowerCase()!==owner.toLowerCase() || membership?.state!=='active' || !allowed)
        return stop('Verify organisation owner permissions for '+owner+' on GitHub.');
    }
    const plans=personal ? ['pro'] : ['team','enterprise','enterprise_cloud'];
    if (visibility==='private' && !plans.includes(account.plan?.name))
      return stop('Verify private branch protection support or confirm public visibility in the Plan tab.');
    const destination=get('repos/'+name,{probe:true});
    if (destination!=='absent')
      return stop(destination==='taken' ? name+' already exists. Inspect it before resuming setup.' :
        'Cannot verify availability of '+name+'. Check GitHub access to private repositories.');
    return 'Ready to create '+visibility+' '+name+'.';
  }
  const root='repos/'+name;
  const repo=get(root);
  if (repo?.full_name!==name || repo.default_branch!=='main' || repo.visibility!==visibility || repo.private!==(visibility==='private'))
    return stop('Check the repository name, visibility and default branch on GitHub. Never change visibility automatically.');
  if (repo.permissions?.admin!==true || repo.permissions?.push!==true)
    return stop('Verify admin and push permissions for '+name+'.');
  const branches=get(root+'/branches?per_page=1');
  if (!Array.isArray(branches) || branches.length)
    return stop('Verify the remote is empty. If already pushed, resume setup and never repeat the push.');
  const missing=['OPENAI_API_KEY','REPO_ADMIN_TOKEN'].filter(key=>get(root+'/actions/secrets/'+key)?.name!==key);
  if (missing.length) return stop('Configure or verify these Actions secrets in GitHub for '+name+': '+missing.join(', ')+'. Never enter values here.');
  return name+' is ready for the first push after local foundation and remote checks.';
}

function verifyProtection(rules, get, root, refuse) {
  if (!Array.isArray(rules) || !rules.some(rule=>rule?.type==='pull_request')) {
    refuse('Protect main with pull requests');
  }
  // Section 6 applies to the combined checks on main, across all active rulesets.
  const checks=new Set();
  for (const rule of rules) {
    if (rule?.type!=='required_status_checks') continue;
    const items=rule.parameters?.required_status_checks;
    if (rule.parameters?.strict_required_status_checks_policy!==true || !Array.isArray(items) || !items.length) {
      refuse('Cannot verify strict required checks on main');
    }
    for (const item of items) {
      if (!requiredChecks.includes(item?.context) || item.integration_id!==15368 || checks.has(item.context)) {
        refuse('Ask Simon about unexpected or duplicate required checks and preserve every protection');
      }
      checks.add(item.context);
    }
  }
  if (checks.size!==requiredChecks.length) refuse('Protect main with the five required GitHub Actions checks');
  const gates = rules.filter(rule=>['pull_request','required_status_checks'].includes(rule.type));
  for (const id of new Set(gates.map(rule=>rule.ruleset_id))) {
    if (!Number.isSafeInteger(id) || id<1) refuse('Cannot verify main bypass policy');
    const policy=get(root+'/rulesets/'+id);
    if (policy.enforcement!=='active' || !Array.isArray(policy.bypass_actors) || policy.bypass_actors.length) {
      refuse('Main requires active rules without bypass actors');
    }
  }
}

function verifyChecks(get, root, head, refuse, exception) {
  const result=get(root+'/commits/'+head+'/check-runs?filter=latest&per_page=100');
  const runs=result.check_runs;
  if (!Array.isArray(runs) || result.total_count!==runs.length) refuse('Cannot verify all setup checks');
  for (const name of requiredChecks) {
    const matches=runs.filter(run=>run?.name===name);
    if (exception && name==='Codex Review') {
      if (matches.length) refuse('Codex Review is present. Reconfirm the setup requirements.');
      continue;
    }
    const run=matches[0];
    if (matches.length!==1 || run.app?.id!==15368 || run.head_sha!==head
      || run.status!=='completed' || run.conclusion!=='success') {
      refuse('Require one successful GitHub Actions check on the setup head for '+name);
    }
  }
}

function changedFiles(get, route, count, documents, isNew, refuse) {
  if (!Number.isInteger(count) || count<1 || count>500) refuse('Invalid setup PR file count');
  const files = new Set();
  for(let page=1; page<=Math.ceil(count/100); page++){
    const entries = get(route+'/files?per_page=100&page='+page);
    if (!Array.isArray(entries)) refuse('Cannot read the setup PR file list');
    for (const entry of entries) {
      const file = entry?.filename;
      const allowed = file==='AGENTS.md' || file==='CLAUDE.md' || (isNew && documents.has(file))
        || /^\.claude\/skills\/[a-z0-9][a-z0-9-]*\/SKILL\.md$/.test(file)
        || /^\.changeset\/[a-z0-9][a-z0-9-]*\.md$/.test(file);
      if (!allowed || entry.previous_filename || !['added','modified'].includes(entry.status)) refuse('Unexpected setup file, deletion or rename');
      files.add(file);
    }
  }
  if (files.size!==count || (isNew && ![...documents.keys(),'AGENTS.md','CLAUDE.md'].every(f=>files.has(f)))) {
    refuse('Incomplete setup PR file list');
  }
  return files;
}

export function verifySetup({plan,repository,url,prior,prd,draft,github,refuse}) {
  const name = setupName(repository, null, refuse);
  const number = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/([1-9][0-9]*)$/.exec(url)?.[1];
  if (!number || url!=='https://github.com/'+name+'/pull/'+number) refuse('Use the setup PR for this repository');
  const get = route => {
    try { return github(route) ?? {}; } catch { refuse('Cannot verify repository setup. Check GitHub access and the reviewed files.'); }
  };
  if (!isSimon(get('user'))) refuse('Sign in with Simon’s GitHub account');
  const root='repos/'+name;
  const repo=get(root);
  // A4 receipts from the private-only writer predate S8 questions.
  const legacy=plan.waitingFor?.approval==='A4' && !plan.questions.some(q=>q.step==='S8');
  const decision=setupDecision(plan,name);
  const exception=repository.isNew && name===pocName && decision?.answer===pocChoice && decision.options.includes(pocChoice);
  if (exception && (repo.id!==1512318656 || number!=='2')) refuse('Wrong repository or PR for this exception');
  const visibility=exception ? 'public' : repository.isNew && !legacy ? visibilityOf(plan,refuse) : 'private';
  if (repo.full_name!==name || repo.default_branch!=='main' || (repository.isNew &&
    (repo.private!==(visibility==='private') || (!legacy && repo.visibility!==visibility)))) refuse('Unexpected repository, visibility or default branch');
  const rules=get(root+'/rules/branches/main');
  if (exception) {
    if (!Array.isArray(rules) || rules.length) refuse('Cannot confirm unprotected main for this exception');
  } else verifyProtection(rules,get,root,refuse);
  const route=root+'/pulls/'+number;
  const pr=get(route);
  if (pr.html_url!==url || pr.base?.repo?.full_name!==name || pr.base.ref!=='main'
    || pr.head?.repo?.full_name!==name || pr.head.ref!=='chore/plan-setup' || !sha(pr.head.sha)) {
    refuse('Use this repository’s chore/plan-setup branch targeting main');
  }
  if (exception && pr.head.sha!==pocHead) refuse('This exception applies only to the confirmed game-1 setup head');
  if (prior) {
    if (prior.url!==url || prior.head!==pr.head.sha) refuse('The reviewed setup head changed. Review the current PR before merging.');
    if (pr.merged!==true || !pr.merged_at || !sha(pr.merge_commit_sha) || !isSimon(pr.merged_by)) refuse('Simon must merge the reviewed setup PR');
  } else if (pr.state!=='open' || pr.merged) refuse('Record an open setup PR before merge');

  verifyChecks(get,root,pr.head.sha,refuse,exception);
  const docs=new Map([['docs/PRD.md',prd],['docs/adr/README.md',draft.index],...draft.decisions.map(d=>['docs/adr/'+d.file,d.markdown])]);
  const files=changedFiles(get,route,pr.changed_files,docs,repository.isNew,refuse);
  const ref=prior ? pr.merge_commit_sha : pr.head.sha;
  const digests=[];
  for(const file of [...new Set([...files,...docs.keys(),'AGENTS.md','CLAUDE.md'])].sort()){
    const blob=get(root+'/contents/'+file+'?ref='+ref);
    if (blob.type!=='file' || blob.encoding!=='base64' || typeof blob.content!=='string') refuse('Missing setup file');
    const bytes=Buffer.from(blob.content,'base64');
    const content=bytes.toString('utf8');
    if (bytes.length>1048576 || !content.trim() || /[\u0000\uFFFD]/.test(content)) refuse('Invalid or empty setup file');
    if (docs.has(file) && !bytes.equals(Buffer.from(docs.get(file)))) refuse('Approved documents must match exactly');
    if (file==='CLAUDE.md' && !content.includes('AGENTS.md')) refuse('CLAUDE.md must point to AGENTS.md for project instructions');
    if (file==='AGENTS.md' && !['docs/PRD.md','docs/adr/README.md'].every(link=>content.includes(link))) refuse('Project instructions must link to the approved documents');
    digests.push([file,createHash('sha256').update(bytes).digest('hex')]);
  }
  const receipt={url,head:pr.head.sha,digests};
  if (exception) receipt.exception={project:name,decision:decision.answer,by:'simon',at:decision.answeredAt,
    waived:['main protection','Codex Review'],passed:requiredChecks.filter(name=>name!=='Codex Review')};
  if (prior && JSON.stringify(receipt)!==JSON.stringify(prior)) refuse('Merged setup files do not match the reviewed files');
  return receipt;
}
