const text = value => typeof value === 'string' && value.trim().length > 0;
export const commit = value => text(value) && /^[0-9a-f]{40}$/.test(value);
export const fields = (value,keys) => value && typeof value === 'object' && !Array.isArray(value)
  && Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value,key));
const validPath = path => text(path) && path.split('/').every(part => /^[a-zA-Z0-9_][a-zA-Z0-9_.-]*$/.test(part));

function validCase(row) {
  if (!fields(row,['test','rule','kind','expected','file','fixtures','sources'])
      || !Array.isArray(row.fixtures) || !Array.isArray(row.sources) || !row.sources.length) return false;
  const paths = [row.file,...row.fixtures,...row.sources];
  return paths.every(validPath) && row.file.endsWith('.test.mjs')
    && new Set(paths.map(p => p.toLowerCase())).size === paths.length
    && [row.test,row.rule,row.expected].every(text) && ['change','existing'].includes(row.kind);
}

export function validPlan(plan) {
  if (!fields(plan,['context','cases'])) return false;
  const {context:c,cases} = plan;
  return fields(c,['version','repository','task','base','author','risk','spec'])
    && c.version===1 && c.risk==='high' && ['claude','codex'].includes(c.author)
    && text(c.repository) && text(c.task) && commit(c.base) && text(c.spec) && /^[0-9a-f]{64}$/.test(c.spec)
    && Array.isArray(cases) && cases.length>0 && cases.every(validCase)
    && new Set(cases.map(row=>row.test)).size===cases.length;
}
