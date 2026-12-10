function parseEvents(raw) {
  try { return raw.trim().split('\n').filter(Boolean).map(line => JSON.parse(line)); }
  catch { return []; }
}
export function validEvents(raw) {
  const events = parseEvents(raw);
  return events.some(event => event.type === 'turn.completed') &&
    !events.some(event => ['error','turn.failed'].includes(event.type));
}
export function readEvidence(raw, file, content) {
  if (!validEvents(raw) || !content.trim()) return false;
  return parseEvents(raw).some(event => {
    const item = event.item;
    if (event.type !== 'item.completed' || item?.type !== 'command_execution' || item.exit_code !== 0 || item.status !== 'completed') return false;
    // Conservative evidence: the requested standalone cat and the complete file in its output.
    // Unsupported reading tools are invalid, not silently counted as a successful treatment.
    const command = item.command ?? '';
    if (/\b(echo|printf)\b|[<>]|&&|\|\||;/.test(command)) return false;
    const quoted = [JSON.stringify(file), `'${file}'`, file];
    const matched = quoted.some(path => ['cat -- ','cat '].some(prefix=>{
      const start=command.indexOf(prefix+path);
      if(start<0)return false;
      const rest=command.slice(start+prefix.length+path.length);
      return rest==='' || /^[\s'\"]/.test(rest);
    }));
    return matched && (item.aggregated_output ?? '').includes(content.trim());
  });
}
export function judgeUsedTools(raw) {
  return parseEvents(raw).some(event => ['command_execution','mcp_tool_call','web_search','file_change'].includes(event.item?.type));
}

export function loadedSkill(raw, skill) {
  return parseEvents(raw).some(event => {
    const item=event.item;
    return event.type==='item.completed' && item?.type==='command_execution' && item.exit_code===0 &&
      (item.command ?? '').includes(`/${skill}/`);
  });
}
