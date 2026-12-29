// S9 input is private JSON. The approved artifact is the complete, deterministic Markdown brief.
// Field values occupy one line in a writer-owned Markdown structure.
const line = x => typeof x === 'string' && x.length > 0 && x === x.trim()
  && !/[\x00-\x1f\x7f-\x9f\u2028\u2029\u202a-\u202e\u2066-\u2069\uFFFD]/.test(x)
  && !/^(?:#{1,6}(?:\s|$)|[-+*]\s|\d+[.)]\s|[-=_*]{3,}|~~~)/.test(x)
  && !/(?:[a-z][a-z0-9+.-]*:\/\/|\bwww\.|[\w.+-]+@[\w-]+\.)/i.test(x)
  && !/[<>\x60]|\]\s*[(\[:]/.test(x);
const list = x => Array.isArray(x) && x.length && x.every(line);
const bullets = (items,prefix='- ') => items.map(x=>prefix+x).join('\n');

export function backlog(raw, refuse) {
  const invalid = reason => refuse('Invalid backlog: '+reason);
  let rows;
  try { rows=JSON.parse(raw); } catch { invalid('use a JSON array'); }
  if (!Array.isArray(rows) || !rows.length || rows.length>500) invalid('provide 1 to 500 items');
  const byId=new Map();
  const prefix=String(rows[0]?.id).split('-')[0];
  for (const item of rows) {
    if (!line(item?.id) || !/^[A-Z][A-Z0-9]{0,15}-[0-9]{3,}$/.test(item.id) || item.id.length>64
      || !item.id.startsWith(prefix+'-') || byId.has(item.id)) invalid('use unique IDs with one project prefix');
    if (![item.title,item.outcome,item.context].every(line) || (item.id+' '+item.title).length>200
      || ![item.readFirst,item.tasks,item.acceptance,item.validation,item.labels].every(list)) invalid('incomplete brief for '+item.id);
    if (!['P0','P1','P2'].includes(item.priority) || !line(item.gate) || !/^(g|pl)\d+$/.test(item.gate)
      || new Set(item.labels).size!==item.labels.length || !item.labels.every(l=>/^(epic|type:(api|backend|web|decision|docs|infra|qa|security)|accessibility|enhancement|bug|documentation)$/.test(l))
      || item.labels.includes('epic')!==(item.parent===null)) invalid('check planning fields for '+item.id);
    if (!Array.isArray(item.dependencies) || new Set(item.dependencies).size!==item.dependencies.length) invalid('check dependencies for '+item.id);
    byId.set(item.id,item);
  }

  const children=new Map(rows.filter(r=>r.parent===null).map(r=>[r.id,[]]));
  for (const item of rows) {
    if (item.parent===null) continue;
    if (!children.has(item.parent)) invalid('unknown parent for '+item.id);
    children.get(item.parent).push(item);
  }
  const done=new Set(), visiting=new Set();
  function visit(id) {
    if (!byId.has(id)) invalid('unknown dependency');
    if (visiting.has(id)) invalid('dependency cycle at '+id);
    if (done.has(id)) return;
    visiting.add(id);
    for(const dependency of byId.get(id).dependencies) visit(dependency);
    visiting.delete(id);
    done.add(id);
  }
  for(const id of byId.keys()) visit(id);

  const ordered=[];
  for(const [id,issues] of children) {
    if (!issues.length) invalid('epic needs a child issue');
    ordered.push(byId.get(id),...issues);
  }
  const parts=ordered.map(({id,title})=>({id,label:id+' '+title}));
  return {parts,markdown:ordered.map(brief).join('\n')};
}

function brief(item) {
  const {id,title,parent,priority,gate,labels,dependencies}=item;
  const status=parent && !dependencies.length?'Ready':'Backlog';
  return [
    '## '+id+' '+title,
    parent?'Parent issue: '+parent:'Epic',
    '### Outcome',item.outcome,
    '### Context',item.context,
    '### Read first',bullets(item.readFirst),
    '### Tasks',bullets(item.tasks),
    '### Acceptance criteria',bullets(item.acceptance,'- [ ] '),
    '### Dependencies',dependencies.length?'Blocked by '+dependencies.join(', '):'None',
    '### Planning',bullets(['Priority: '+priority,'Status: '+status,'Gate: '+gate,'Labels: '+[...labels,priority,'phase:'+gate].join(', ')]),
    '### Validation',bullets(item.validation)
  ].join('\n\n')+'\n';
}
