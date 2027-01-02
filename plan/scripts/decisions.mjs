// Only the planner contacts GitHub. All routes are fixed except validated names, numbers and commit IDs.
import { execFileSync } from 'node:child_process';

// A 404 can hide an inaccessible private repository. Require a full repo scope
// and namespace ownership (checked by setupReadiness) before trusting it.
export function probeRepository(route, execute) {
  try {
    execute('gh', ['api','--hostname','github.com','--include',route],
      { timeout:15000, maxBuffer:2*1024*1024, stdio:['ignore','pipe','pipe'] });
    return 'taken';
  } catch (error) {
    const headers=error.stdout?.toString().split(/\r?\n\r?\n/)[0] ?? '';
    const scopes=/^x-oauth-scopes:[ \t]*(.*)$/im.exec(headers)?.[1].split(',').map(s=>s.trim());
    if (error.status===1 && /^HTTP\/[0-9.]+ 404\b/.test(headers)
      && scopes?.includes('repo') && !/^x-github-sso:/im.test(headers)) return 'absent';
    throw error;
  }
}

export function githubRead(route, {probe=false,query,variables}={}) {
  if (probe) return probeRepository(route,execFileSync);
  if(route==='graphql'){
    return JSON.parse(execFileSync('gh',['api','--hostname','github.com','graphql','--input','-'],
      {input:JSON.stringify({query,variables}),timeout:30000,maxBuffer:8*1024*1024,stdio:['pipe','pipe','pipe']}));
  }
  return JSON.parse(execFileSync('gh', ['api', '--hostname', 'github.com', route],
    { timeout: 15000, maxBuffer: 2 * 1024 * 1024, stdio: ['ignore','pipe','pipe'] }));
}

const text = value => typeof value === 'string' && value.trim() && !/[\u0000\uFFFD]/.test(value);
export function decisions(raw, layers, refuse) {
  let draft;
  try { draft = JSON.parse(raw); } catch { refuse('Invalid ADR JSON'); }
  if (!text(draft?.index) || !Array.isArray(draft.decisions)) refuse('ADR index and decisions required');
  const required = new Set(layers.filter(x => x.proposal === 'change').map(x => x.id));
  const parts = [];
  const records = draft.decisions.map(item => {
    const { file, layer, title, markdown } = item ?? {};
    const number = typeof file === 'string' && /^([0-9]{4})-[a-z0-9]+(?:-[a-z0-9]+)*\.md$/.exec(file)?.[1];
    const id = 'ADR-' + number;
    if (!number || number === '0000' || parts.some(p => p.id === id) || !draft.index.includes('('+file+')')
      || !text(title) || !text(markdown) || (layer !== null && !layers.some(x => x.id === layer))) refuse('Invalid ADR number, index link, title, layer or document');
    for (const section of ['Context','Decision','Alternatives Considered','Consequences','Validation']) {
      if (!markdown.split(/\r?\n/).some(line => line.trim().toLowerCase() === '## '+section.toLowerCase())) refuse('ADR needs '+section);
    }
    required.delete(layer);
    parts.push({id, label:title});
    return {file, layer, title, markdown};
  });
  if (required.size) refuse('Missing ADR for '+[...required].join(', '));
  return {parts, snapshot:JSON.stringify({index:draft.index, decisions:records})};
}

function project(repository, refuse) {
  if (repository.name) return repository.name;
  let origin;
  try {
    origin = execFileSync('git',['-C',repository.path,'config','--local','--get','remote.origin.url'],
      {timeout:5000, encoding:'utf8', stdio:['ignore','pipe','pipe']}).trim();
  } catch { refuse('Cannot identify the repository origin'); }
  const name = /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+\/[\w.-]+)$/.exec(origin)?.[1];
  if (!name) refuse('Use a GitHub repository origin');
  return name.replace(/\.git$/, '');
}

// Simon's GitHub account is the approval authority, independent of the current gh session.
export const isSimon = user => user?.id === 31061938 && user.login?.toLowerCase() === 'simonholmes001';

function verifyFiles(get, route, count, draft, refuse) {
  const remaining = new Set(['docs/PRD.md','docs/adr/README.md',...draft.decisions.map(record=>'docs/adr/'+record.file)]);
  if (count !== remaining.size) refuse('The PR file count does not match the reviewed documents');
  for (let page = 1; page <= Math.ceil(count / 100); page++) {
    const files = get(route+'/files?per_page=100&page='+page);
    if (!Array.isArray(files)) refuse('Cannot read the PR file list');
    for (const file of files) {
      if (!remaining.delete(file?.filename) || !['added','modified'].includes(file.status) || file.previous_filename) {
        refuse('Unexpected PR file, deletion or rename');
      }
    }
  }
  if (remaining.size) refuse('Incomplete PR file list');
}

const sha = value => typeof value === 'string' && /^[a-f0-9]{40}$/.test(value);
export function verifyPr({repository, url, branch, expectedHead, snapshot, prd, github, refuse}) {
  const match = /^https:\/\/github\.com\/([\w.-]+\/[\w.-]+)\/pull\/([1-9]\d*)$/.exec(url);
  if (!match || match[1].split('/').some(s=>s==='.' || s==='..')
    || match[1].toLowerCase() !== project(repository, refuse).toLowerCase()) refuse('PR must belong to this project repository');
  const get = route => {
    try { return github(route) ?? {}; } catch { refuse('Cannot verify GitHub PR. Check gh access and retry.'); }
  };
  const root = 'repos/'+match[1];
  const route = root+'/pulls/'+match[2];
  const pr = get(route);
  if (!isSimon(get('user'))) refuse('Sign in with Simon’s GitHub account');
  const {head, base} = pr;
  if (pr.html_url !== url || base?.repo?.full_name !== match[1] || base.ref !== 'main'
    || head?.repo?.full_name !== match[1] || !sha(head.sha) || !head.ref?.startsWith('docs/')
    || (!expectedHead && head.ref !== branch)) refuse('Use the S6 docs branch in this repository targeting main');
  if (expectedHead) {
    if (head.sha !== expectedHead) refuse('The reviewed PR head changed');
    if (!pr.merged || !pr.merged_at || !sha(pr.merge_commit_sha) || !isSimon(pr.merged_by)) refuse('The signed-in owner must merge the reviewed PR');
  } else if (pr.state !== 'open' || pr.merged) refuse('Review an open PR before merge');
  const ref = expectedHead ? pr.merge_commit_sha : head.sha;
  function verify(file, wanted) {
    const blob = get(root+'/contents/'+file+'?ref='+ref);
    if (blob.type !== 'file' || blob.encoding !== 'base64' || typeof blob.content !== 'string'
      || !Buffer.from(blob.content,'base64').equals(Buffer.from(wanted))) refuse(file+' does not match the reviewed document');
  }
  const draft = JSON.parse(snapshot);
  verifyFiles(get, route, pr.changed_files, draft, refuse);
  verify('docs/PRD.md',prd);
  verify('docs/adr/README.md',draft.index);
  for (const record of draft.decisions) verify('docs/adr/'+record.file,record.markdown);
  return head.sha;
}
