import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ensureRuleset } from '../ruleset.mjs';
const committed=()=>JSON.parse(readFileSync(new URL('../../.github/required-checks.json',import.meta.url),'utf8'));
const statusRule=spec=>spec.rules.find(r=>r.type==='required_status_checks').parameters;
const prRule=spec=>spec.rules.find(r=>r.type==='pull_request').parameters;
const rejects=async(change)=>{const spec=committed();change(spec);await assert.rejects(ensureRuleset(()=>{throw Error('API must not be called');},'plugins',spec),/Ruleset/);};
test('creates or updates only the named ruleset when the committed spec is applied',async()=>{
 const spec=committed();
 for(const existing of [[],[{id:7,name:spec.name}]]){
  const calls=[];await ensureRuleset(async(method,path,body)=>{calls.push({method,path,body});return method==='GET'?existing:{};},'plugins',spec);
  assert.equal(calls[1].method,existing.length?'PUT':'POST');assert.deepEqual(calls[1].body,spec);
 }
});
test('rejects bypasses and missing required checks',async()=>{
 await rejects(spec=>{spec.bypass_actors=[{actor_id:1}];});
 await rejects(spec=>{spec.rules=spec.rules.filter(r=>r.type!=='required_status_checks');});
});
test('rejects required checks not bound to the GitHub Actions integration',async()=>{
 await rejects(spec=>{statusRule(spec).required_status_checks[0].integration_id=1;});
 await rejects(spec=>{delete statusRule(spec).required_status_checks[2].integration_id;});
 await rejects(spec=>{statusRule(spec).required_status_checks.push({context:'Extra',integration_id:15368});});
 await rejects(spec=>{statusRule(spec).strict_required_status_checks_policy=false;});
});
test('rejects weakened pull request, deletion, force-push and enforcement settings',async()=>{
 await rejects(spec=>{prRule(spec).dismiss_stale_reviews_on_push=false;});
 await rejects(spec=>{prRule(spec).required_review_thread_resolution=false;});
 await rejects(spec=>{spec.rules=spec.rules.filter(r=>r.type!=='deletion');});
 await rejects(spec=>{spec.rules=spec.rules.filter(r=>r.type!=='non_fast_forward');});
 await rejects(spec=>{spec.enforcement='evaluate';});
 await rejects(spec=>{spec.conditions.ref_name.include=['refs/heads/other'];});
});
