import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../../', import.meta.url));
const files = ['AGENTS.md', 'CLAUDE.md'];
const installed = ['.codex/AGENTS.md', '.claude/CLAUDE.md'];
const read = name => readFileSync(join(root, 'global-instructions', name), 'utf8');

test('Factory handoff retains the shared test design and explicit workflow approval rules', () => {
  const agents = read(files[0]).split('## 4. ')[1].split('## 5. ')[0];
  const claude = read(files[1]);
  assert.ok(agents.includes('Behaviour matrix'));
  assert.ok(agents.includes('independent review'));
  assert.ok(claude.includes('Switchboard Factory'));
  assert.ok(claude.includes('A6 approval'));
  assert.match(claude, /^@~\/.codex\/AGENTS.md$/m);
});

function fixture(t, claude = read(files[1])) {
  mkdirSync(join(root,'.artifacts'), {recursive:true});
  const home = mkdtempSync(join(root,'.artifacts/factory-'));
  t.after(() => rmSync(home, {recursive:true,force:true}));
  const env = {PATH:process.env.PATH, HOME:home, GIT_CONFIG_NOSYSTEM:'1'};
  const git = (...args) => execFileSync('git', args, {cwd:home, env, encoding:'utf8', stdio:'pipe'}).trim();
  git('init','-q','-b','test/instructions');
  for (const dir of ['global-instructions','.claude','.codex']) mkdirSync(join(home,dir));
  for (const [i,name] of files.entries()) {
    const target = join(home,'global-instructions',name);
    writeFileSync(target, i ? claude : read(name));
    symlinkSync(target, join(home,installed[i]));
  }
  git('add','global-instructions');
  const pin = git('-c','user.name=Fixture','-c','user.email=fixture@example.invalid',
    'commit-tree',git('write-tree'),'-m','test: fixture instructions');
  function run(sha = pin, extra = {}) {
    const result = spawnSync(process.execPath,[join(root,'scripts/factory-preflight.mjs'),home,sha],
      {cwd:home, env:{...env,...extra},encoding:'utf8'});
    assert.equal(result.stderr,'');
    const decision = JSON.parse(result.stdout);
    assert.equal(result.status, decision.status === 'ready' ? 0 : 1);
    return decision;
  }
  return {home,run,pin};
}

test('exact pinned globals are ready and a branch, short or unknown revision is blocked', t => {
  const {pin,run} = fixture(t);
  assert.deepEqual(run(), {status:'ready', revision:pin});
  for (const rev of ['HEAD',pin.slice(0,7),'0'.repeat(40),'--help']) assert.equal(run(rev).status,'blocked');
});

for (const [i,name] of files.entries()) test(name + ' must exist and match committed bytes', t => {
  const {home,run} = fixture(t);
  writeFileSync(join(home,'global-instructions',name),'private unexpected content');
  const decision = run();
  assert.equal(decision.status,'blocked');
  assert.ok(!JSON.stringify(decision).includes('private unexpected content'));
  rmSync(join(home,installed[i]));
  assert.equal(run().status,'blocked');
});

test('unsupported homes, Codex override or missing shared import stop the check', t => {
  const {home,run} = fixture(t);
  for (const variable of ['CLAUDE_CONFIG_DIR','CODEX_HOME']) {
    assert.equal(run(undefined,{[variable]:home}).status,'blocked');
  }
  writeFileSync(join(home,'.codex/AGENTS.override.md'),'override');
  assert.equal(run().status,'blocked');
  assert.equal(fixture(t,'# No shared import').run().status,'blocked');
});

test('a matching installation predating the Factory handoff is not ready', t => {
  assert.equal(fixture(t,'@~/.codex/AGENTS.md\n').run().status,'blocked');
});

test('only an exact active shared import in the Claude instructions is accepted', t => {
  for (const replacement of ['', '@~/Xcodex/AGENTS.md', '@~/.codex/AGENTSXmd', '# @~/.codex/AGENTS.md']) {
    const changed = read(files[1]).replace('@~/.codex/AGENTS.md', replacement);
    assert.equal(fixture(t,changed).run().reason, 'Missing shared instruction import', replacement);
  }
});
