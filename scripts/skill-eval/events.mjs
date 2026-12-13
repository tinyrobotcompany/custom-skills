import {TRANSIENT_CODEX} from './limits.mjs';
function parseEvents(raw) {
  try { return raw.trim().split('\n').filter(Boolean).map(line => JSON.parse(line)); }
  catch { return []; }
}
export function validEvents(raw) {
  const events = parseEvents(raw);
  return events.some(event => event.type === 'turn.completed') &&
    !events.some(event => event.type === 'turn.failed' || (event.type === 'error' && !TRANSIENT_CODEX.test(event.message ?? '')));
}
export function readEvidence(raw, file, content) {
  if (!validEvents(raw) || !content.trim()) return false;
  return parseEvents(raw).some(event => {
    const item = event.item;
    if (event.type !== 'item.completed' || item?.type !== 'command_execution' || item.exit_code !== 0 || item.status !== 'completed') return false;
    // Conservative evidence: the requested standalone cat and the complete file in its output.
    // Unsupported reading tools are invalid, not silently counted as a successful treatment.
    const command = (item.command ?? '').trim();
    if (/[\n\r'"`$\\]/.test(file)) return false;
    const quoted = [JSON.stringify(file), `'${file}'`];
    if (/^[\w/.:_-]+$/.test(file)) quoted.push(file);
    const commands = quoted.flatMap(path => ['cat -- '+path,'cat '+path]);
    // Whitelist the whole command, including the CLI's observed shell wrappers.
    const accepted = commands.flatMap(cat => [cat,...['/bin/zsh','/bin/bash','/bin/sh','zsh','bash','sh'].flatMap(shell =>
      ['-lc','-c'].flatMap(flag => [`${shell} ${flag} '${cat}'`,`${shell} ${flag} ${JSON.stringify(cat)}`]))]);
    const matched = accepted.includes(command);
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
      new RegExp('/(?:[^/\\s]+:)?'+skill+'/').test(item.command ?? '');
  });
}
