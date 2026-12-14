import {appendFileSync,existsSync,mkdirSync,readFileSync,rmdirSync} from 'node:fs';
import {dirname} from 'node:path';

// A reconnect notice that the CLI recovered from; any other error event still invalidates the answer.
export const TRANSIENT_CODEX=/^Reconnecting\.\.\./;
// The one Claude retry-notice shape that validity tolerates and summaries count.
export const isClaudeRetry=event=>event?.type==='system'&&event.subtype==='api_retry';
const RATE_LIMIT=/\b429\b|rate.?limit|usage limit|quota/i;

function parse(raw) {
  return String(raw??'').split('\n').filter(Boolean).flatMap(line=>{
    try { const event=JSON.parse(line); return event&&typeof event==='object'?[event]:[]; }
    catch { return []; }
  });
}
// Returns why a call produced no scoreable answer for reasons unrelated to its content, or null.
// Such calls are retried later instead of being saved. A real answer is always kept; Claude's 429 quota
// notice is not an answer even though the CLI returns its text in the answer field.
export function retryLater(engine,result) {
  const events=parse(result.events);
  if(engine==='claude'){
    const final=events.findLast(e=>e.type==='result');
    // Claude delivers its quota notice as an error result whose text is the limit message, never an answer.
    if(final?.is_error===true&&final.api_error_status===429)return 'quota';
  }
  // A call that finished its turn, or produced any answer, is saved and judged on its merits.
  if(result.answer?.trim()||events.some(e=>e.type==='turn.completed'||e.type==='result'))return null;
  if(result.exitCode===-1&&/timeout/i.test(result.stderr??''))return 'timeout';
  if(engine==='codex'&&events.some(e=>e.type==='error'&&RATE_LIMIT.test(e.message??'')))return 'rate-limit';
  return null;
}
export function usage(engine,raw) {
  // Null means the stream carried no usage data: unknown, never counted as zero.
  const total={input:0,cachedInput:0,output:0};let found=false;
  for(const event of parse(raw)){
    const u=event.usage;
    if(!u)continue;
    if(engine==='codex'&&event.type==='turn.completed'){
      found=true;
      total.input+=u.input_tokens??0;total.cachedInput+=u.cached_input_tokens??0;total.output+=u.output_tokens??0;
    }
    if(engine==='claude'&&event.type==='result'){
      found=true;
      const cached=u.cache_read_input_tokens??0;
      total.input+=(u.input_tokens??0)+cached+(u.cache_creation_input_tokens??0);total.cachedInput+=cached;total.output+=u.output_tokens??0;
    }
  }
  return found?total:null;
}
export function transientErrors(engine,raw) {
  return parse(raw).filter(e=>engine==='codex'?e.type==='error'&&TRANSIENT_CODEX.test(e.message??''):isClaudeRetry(e)).length;
}
function withLock(file,action) {
  const lock=file+'.lock';
  for(let attempt=0;;attempt++){
    try { mkdirSync(lock); break; }
    catch(error){
      if(error.code!=='EEXIST'||attempt>=200)throw Error(`Call ledger is locked: ${lock} (remove it only if no evaluation is running)`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,10);
    }
  }
  try { return action(); } finally { rmdirSync(lock); }
}
// A campaign-wide cap on live calls per engine, shared by every skill run that uses the same ledger.
export function createBudget({ledger,maxCalls}) {
  if(!Number.isSafeInteger(maxCalls)||maxCalls<1)throw Error('maxCalls must be a positive integer');
  const used=()=>{
    const counts={};
    if(!existsSync(ledger))return counts;
    for(const line of readFileSync(ledger,'utf8').split('\n').filter(Boolean)){
      let entry;
      try { entry=JSON.parse(line); } catch { throw Error('Unreadable call ledger: '+ledger); }
      counts[entry.engine]=(counts[entry.engine]??0)+1;
    }
    return counts;
  };
  return {used,reserve(engine,role){
    mkdirSync(dirname(ledger),{recursive:true});
    withLock(ledger,()=>{
      if((used()[engine]??0)>=maxCalls)throw Error(`Call budget exhausted for ${engine} (${maxCalls})`);
      appendFileSync(ledger,JSON.stringify({engine,role,at:new Date().toISOString()})+'\n');
    });
  }};
}
