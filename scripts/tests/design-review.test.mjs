import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {designReviewCases} from './skill-eval-study-fixture.mjs';
import {loadCases} from '../skill-eval/cases.mjs';

const root = new URL('../../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const cli = fileURLToPath(new URL('scripts/design-review.mjs',root));
const design = {
  repository:'example/editor', task:'issue-17', base:'a'.repeat(40), author:'codex',
  attempt:1, risks:['approval'], requirements:['Only assigned editors can approve a release.'],
  scenarios:[{rule:'approval',test:'terminal skip refused',expected:'release stays pending'}],
};

function run(args, input) {
  const result = spawnSync(process.execPath,[cli,...args],{encoding:'utf8',input:JSON.stringify(input)});
  assert.match(result.stdout, /"status"/, 'expected a structured offline decision');
  const body = JSON.parse(result.stdout);
  assert.equal(result.status, {prepared:0, reviewed:0, blocked:1, 'needs-assessment':2}[body.status]);
  return body;
}

test('standalone skill is discoverable, routed and backed by the three offline scenarios', () => {
  assert.deepEqual(loadCases(fileURLToPath(new URL('evals',root)), 'test-design-review').map(c=>c.id),
    designReviewCases);
  for (const file of ['CATALOG.md','global-instructions/AGENTS.md','test-driven-development/SKILL.md',
    'pull-request-review/SKILL.md','test-design-review/agents/openai.yaml']) {
    assert.ok(read(file).includes('test-design-review'),file);
  }
  assert.match(read('test-design-review/SKILL.md'), /^---\nname: test-design-review\n/);
});

test('both reviewer directions prepare a read-only assignment without launching it', () => {
  for (const [author,reviewer] of [['codex','claude'],['claude','codex']]) {
    const input={...design,author};
    const prepared=run(['prepare'],input);
    assert.equal(prepared.status,'prepared');
    assert.equal(prepared.reviewer,reviewer);
    assert.match(prepared.prompt,/read-only/i);
    assert.match(prepared.prompt,/terminal skip refused/);
    assert.match(prepared.digest,/^[0-9a-f]{64}$/);
    assert.deepEqual(run(['prepare'],input),prepared);
  }
});

test('incomplete designs or extra implementation context cannot be prepared', () => {
  for (const field of Object.keys(design)) {
    const copy=structuredClone(design);
    delete copy[field];
    assert.equal(run(['prepare'],copy).status,'blocked',field);
  }
  for (const override of [{attempt:0},{attempt:'1'},{author:'other'},{base:'main'},{repository:'../project'},{task:' '},
    {risks:[]},{requirements:[' ']},{scenarios:[]},{implementation:'code'},
    {scenarios:[...design.scenarios,...design.scenarios]},{scenarios:[{...design.scenarios[0],expected:''}]}]) {
    assert.equal(run(['prepare'],{...design,...override}).status,'blocked');
  }
  assert.equal(run(['launch'],design).status,'blocked');
});

function envelope(reviewer, answer) {
  return reviewer === 'claude'
    ? JSON.stringify({type:'result',subtype:'success',is_error:false,result:answer})
    : [{type:'thread.started'},{type:'turn.started'},
      {type:'item.completed',item:{type:'agent_message',text:answer}},
      {type:'turn.completed'}].map(e=>JSON.stringify(e)).join('\n');
}

for (const author of ['codex','claude']) test('bounded CLI answer for ' + author + ' as author', () => {
  const request = {...design,author};
  const {digest,reviewer,assignment} = run(['prepare'],request);
  const response = {confirmed:[],gaps:[],tests:request.scenarios.map(s=>s.test)};
  const reply = (patch={}) => JSON.stringify({assignment,...response,...patch});
  const capture = {digest,reviewer,exitCode:0,output:envelope(reviewer,reply())};
  const check = (patch={},expected='blocked',approval=digest) => {
    const result = run(['check',approval],{design:request,capture:{...capture,...patch}});
    assert.equal(result.status,expected);
    return result;
  };
  const clean=check({},'reviewed');
  assert.equal(clean.digest,digest);
  assert.deepEqual(JSON.parse(clean.answer),response);
  check({},'blocked','f'.repeat(64));
  check({digest:'f'.repeat(64)});
  check({reviewer:author});
  check({exitCode:1});
  assert.equal(run(['check',digest],{design:{...request,task:'changed'},capture}).status,'blocked');
  for (const text of ['{}','```json\n{}\n```',reply({tests:['unknown']}),
    reply({gaps:[null]}),'{"gaps":["missing"],'+reply().slice(1)]) {
    check({output:envelope(reviewer,text)});
  }
  for (const field of ['gaps','confirmed']) {
    const answer=reply({[field]:['review retry behaviour']});
    check({output:envelope(reviewer,answer)},'needs-assessment');
  }
  const bad = reviewer==='claude'
    ? capture.output.replace('"is_error":false','"is_error":true')
    : capture.output.replace('turn.completed','turn.failed');
  check({output:bad});
  check({output:capture.output+'\n'+capture.output});
  check({output:envelope(author,reply())});
});

test('a previous answer cannot be relabelled when the task changes but test names stay the same', () => {
  const initial=run(['prepare'],design);
  const updated={...design,requirements:['Two editors must approve a release.']};
  const {digest,reviewer}=run(['prepare'],updated);
  const answer=JSON.stringify({assignment:initial.assignment,confirmed:[],gaps:[],tests:design.scenarios.map(s=>s.test)});
  const capture={digest,reviewer,exitCode:0,output:envelope(reviewer,answer)};
  assert.equal(run(['check',digest],{design:updated,capture}).status,'blocked');
});
