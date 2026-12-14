import {runCodex} from './runner.mjs';
import {execFileSync} from 'node:child_process';
import {validEvents,readEvidence,judgeUsedTools,loadedSkill} from './events.mjs';
import {runClaude,claudeValid,claudeSessionIsolated,claudeReadEvidence,claudeUsedTools,claudeLoadedSkill} from './claude.mjs';

const runtimes={
  codex:{run:runCodex,valid:validEvents,isolated:stderr=>!/codex_mcp_startup|mcp_server/i.test(stderr??''),read:readEvidence,usedTools:judgeUsedTools,loadedSkill},
  claude:{run:runClaude,isolated:()=>true,valid:(raw,condition)=>claudeValid(raw)&&claudeSessionIsolated(raw,condition),read:claudeReadEvidence,usedTools:claudeUsedTools,loadedSkill:claudeLoadedSkill},
};
export function runtime(engine) {
  if(!Object.hasOwn(runtimes,engine))throw Error('Unsupported engine: '+engine);
  return runtimes[engine];
}
export function runAgent(request) { return runtime(request.engine??'codex').run(request); }
export function inspectRuntime(engine,{exec=execFileSync}={}) {
  runtime(engine);
  return String(exec(engine,['--version'],{encoding:'utf8',timeout:10000})).trim();
}
