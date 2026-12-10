import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync,readdirSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import * as builder from '../build-security-plugin.mjs';
import {readPackage} from '../publish-runner.mjs';
import {prepareUpdate} from '../marketplace-publish.mjs';

const bundles={
 'azure-architecture-and-assurance':['azure-architecture','azure-landing-zone','azure-networking','azure-mcp'],
 'software-architecture':['application-architecture-patterns','app-design-principles','clean-architecture','domain-modeling','api-design','non-functional-requirements','architecture-decision-records','twelve-factor-app'],
 'engineering-delivery':['branch-discipline','pull-request-review','repository-bootstrap','github-mcp','gh-project-ops','production-incident-root-cause'],
 'agent-development-and-mcp':['microsoft-agent-framework','microsoft-agent-framework-mcp','mcp-servers'],
};
const sha='a'.repeat(40);
for(const [name,skills] of Object.entries(bundles)){
 test(`${name}: builds complete sources and prepares an isolated publication`,t=>{
  const output=builder.buildPlugin(name);t.after(()=>rmSync(output,{recursive:true,force:true}));
  const files=readPackage(join(output,name));
  assert.deepEqual(readdirSync(join(output,name,'skills')).sort(),[...skills].sort());
  for(const skill of skills){
   const source=readPackage(resolve(skill));
   for(const [path,content] of Object.entries(source))assert.equal(files[`skills/${skill}/${path}`],content);
  }
  for(const host of ['claude','codex'])assert.equal(JSON.parse(files[`.${host}-plugin/plugin.json`]).name,name);
  const other={'plugins/unrelated/README.md':'Keep me'};
  const plan=prepareUpdate(files,sha,other);
  assert.equal(plan.files['plugins/unrelated/README.md'],undefined);
  assert.equal(JSON.parse(plan.files[`plugins/${name}/provenance.json`]).sourceCommit,sha);
  assert.match(plan.branch,new RegExp(name));
  assert.equal(prepareUpdate(files,sha,{...other,...plan.files}),null);
  const missing={...files};delete missing[`skills/${skills[0]}/SKILL.md`];
  assert.throws(()=>prepareUpdate(missing,sha,{}),/Missing/);
 });
}
test('publication refuses oversized packages before any API writes',()=>{
 const name='software-architecture',output=builder.buildPlugin(name);
 try{
  const files=readPackage(join(output,name));files['README.md']='x'.repeat(120000);
  assert.throws(()=>prepareUpdate(files,sha,{}),/review.*limit/i);
 }finally{rmSync(output,{recursive:true,force:true});}
});
