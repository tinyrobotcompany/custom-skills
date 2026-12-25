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

function verifyChecks(get, root, head, refuse) {
  const result=get(root+'/commits/'+head+'/check-runs?filter=latest&per_page=100');
  const runs=result.check_runs;
  if (!Array.isArray(runs) || result.total_count!==runs.length) refuse('Cannot verify all setup checks');
  for (const name of requiredChecks) {
    const matches=runs.filter(run=>run?.name===name);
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

export function verifySetup({repository,url,prior,prd,draft,github,refuse}) {
  const name = setupName(repository, null, refuse);
  const number = /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/pull\/([1-9][0-9]*)$/.exec(url)?.[1];
  if (!number || url!=='https://github.com/'+name+'/pull/'+number) refuse('Use the setup PR for this repository');
  const get = route => {
    try { return github(route) ?? {}; } catch { refuse('Cannot verify repository setup. Check GitHub access and the reviewed files.'); }
  };
  if (!isSimon(get('user'))) refuse('Sign in with Simon’s GitHub account');
  const root='repos/'+name;
  const repo=get(root);
  if (repo.full_name!==name || repo.default_branch!=='main' || (repository.isNew && repo.private!==true)) refuse('Unexpected repository, visibility or default branch');
  verifyProtection(get(root+'/rules/branches/main'),get,root,refuse);
  const route=root+'/pulls/'+number;
  const pr=get(route);
  if (pr.html_url!==url || pr.base?.repo?.full_name!==name || pr.base.ref!=='main'
    || pr.head?.repo?.full_name!==name || pr.head.ref!=='chore/plan-setup' || !sha(pr.head.sha)) {
    refuse('Use this repository’s chore/plan-setup branch targeting main');
  }
  if (prior) {
    if (prior.url!==url || prior.head!==pr.head.sha) refuse('The reviewed setup head changed. Review the current PR before merging.');
    if (pr.merged!==true || !pr.merged_at || !sha(pr.merge_commit_sha) || !isSimon(pr.merged_by)) refuse('Simon must merge the reviewed setup PR');
  } else if (pr.state!=='open' || pr.merged) refuse('Record an open setup PR before merge');

  verifyChecks(get,root,pr.head.sha,refuse);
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
  if (prior && JSON.stringify(receipt)!==JSON.stringify(prior)) refuse('Merged setup files do not match the reviewed files');
  return receipt;
}
