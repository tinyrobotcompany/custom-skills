import {spawn} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {join} from 'node:path';
import {ISOLATION_POLICY} from './runner.mjs';
import {isClaudeRetry} from './limits.mjs';

function parse(raw) {
  try {
    const events=raw.trim().split('\n').filter(Boolean).map(JSON.parse);
    return events.every(e=>e&&typeof e==='object'&&!Array.isArray(e))?events:[];
  }
  catch { return []; }
}
const blocks=event=>Array.isArray(event.message?.content)?event.message.content:[];
export function claudeArgs(request) {
  const args=['--print','--output-format','stream-json','--verbose','--no-session-persistence',
    '--disable-slash-commands','--permission-mode','dontAsk','--permission-prompts','none',
    '--tools',request.condition==='judge'?'':'Read',
    '--strict-mcp-config','--mcp-config','{"mcpServers":{}}','--no-chrome',
    '--append-system-prompt',ISOLATION_POLICY];
  if(request.condition!=='judge')args.push('--allowedTools','Read');
  if(request.skillsRoot&&request.condition==='skill')args.push('--add-dir',join(request.skillsRoot,request.skill));
  if(request.model)args.push('--model',request.model);
  if(request.effort)args.push('--effort',request.effort);
  if(request.schema)args.push('--json-schema',readFileSync(request.schema,'utf8'));
  return args;
}
export function claudeValid(raw) {
  const events=parse(raw),result=events.at(-1);
  return result?.type==='result' && result.subtype==='success' && result.is_error===false &&
    !events.some(e=>e.type==='error'||e.is_error===true||((e.error||e.subtype==='api_retry')&&!isClaudeRetry(e)));
}
export function claudeSessionIsolated(raw,condition) {
  const events=parse(raw);
  const allowed=condition==='judge'?'StructuredOutput':'Read';
  if(events.some(e=>blocks(e).some(b=>b.type==='tool_use'&&b.name!==allowed)))return false;
  const starts=events.filter(e=>e.type==='system'&&e.subtype==='init');
  if(starts.length!==1)return false;
  const init=starts[0];
  if(!Array.isArray(init.skills)||init.skills.length||!Array.isArray(init.mcp_servers)||init.mcp_servers.length||!Array.isArray(init.tools))return false;
  if(condition==='judge')return init.tools.every(name=>name==='StructuredOutput');
  return init.tools.length===1&&init.tools[0]==='Read';
}
export function claudeResult(raw) {
  const events=parse(raw),result=events.findLast(e=>e.type==='result');
  return {answer:result?.structured_output?JSON.stringify(result.structured_output):result?.result??'',
    models:Object.keys(result?.modelUsage??{}),usage:result?.usage??null};
}
function textContent(value) {
  if(typeof value==='string')return value;
  return Array.isArray(value)?value.filter(b=>b.type==='text').map(b=>b.text).join('\n'):'';
}
export function claudeReadEvidence(raw,file,content) {
  if(!claudeValid(raw)||!content.trim())return false;
  const reads=new Set();
  for(const event of parse(raw))for(const block of blocks(event)){
    if(block.type==='tool_use'&&block.name==='Read'&&block.input?.file_path===file&&!block.input.offset&&!block.input.limit)reads.add(block.id);
    if(block.type==='tool_result'&&reads.has(block.tool_use_id)&&block.is_error!==true){
      const text=textContent(block.content).replace(/^\s*\d+[→\t]/gm,'');
      if(text.includes(content.trim()))return true;
    }
  }
  return false;
}
export function claudeUsedTools(raw) {
  return parse(raw).some(e=>blocks(e).some(b=>b.type==='tool_use'&&b.name!=='StructuredOutput'));
}
export function claudeLoadedSkill(raw,skill) {
  return parse(raw).some(e=>blocks(e).some(b=>b.type==='tool_use'&&b.name==='Read'&&
    (b.input?.file_path??'').split('/').some(part=>part===skill||part.endsWith(':'+skill))));
}
export function runClaude(request,{spawnCommand=spawn,timeoutMs=15*60*1000}={}) {
  return new Promise(resolve=>{
    let child,events='',stderr='',settled=false,timer;
    const finish=(exitCode,error='')=>{
      if(settled)return;settled=true;clearTimeout(timer);
      resolve({exitCode,...claudeResult(events),events,stderr:stderr+error});
    };
    try {
      child=spawnCommand('claude',claudeArgs(request),{cwd:request.cwd,stdio:['pipe','pipe','pipe']});
      timer=setTimeout(()=>{child.kill('SIGTERM');finish(-1,'Claude timeout');},timeoutMs);
      child.stdout.on('data',chunk=>{events+=chunk;});
      child.stderr.on('data',chunk=>{stderr+=chunk;});
      child.on('error',error=>finish(-1,error.message));
      child.on('close',code=>finish(code??-1));
      child.stdin.on('error',error=>finish(-1,error.message));
      child.stdin.end(request.prompt);
    } catch(error){finish(-1,error.message);}
  });
}
