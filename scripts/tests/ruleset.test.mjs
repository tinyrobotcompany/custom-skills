import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ensureRuleset } from '../ruleset.mjs';
const checks=['Branch Name','PR Title (Conventional Commits)','CI Required','Security Audit Required','Codex Review'];
const spec={name:'Repository delivery',bypass_actors:[],rules:[{type:'required_status_checks',parameters:{strict_required_status_checks_policy:true,required_status_checks:checks.map(context=>({context,integration_id:15368}))}}]};
test('creates or updates only the named strict ruleset with exactly five checks',async()=>{
 for(const existing of [[],[{id:7,name:spec.name}]]){
  const calls=[];await ensureRuleset(async(method,path,body)=>{calls.push({method,path,body});return method==='GET'?existing:{};},'plugins',spec);
  assert.equal(calls[1].method,existing.length?'PUT':'POST');assert.deepEqual(calls[1].body,spec);
 }
});
test('rejects bypasses and missing required checks',async()=>{
 await assert.rejects(ensureRuleset(()=>{},'plugins',{...spec,bypass_actors:[{}]}));
 await assert.rejects(ensureRuleset(()=>{},'plugins',{...spec,rules:[]}));
});
