import {test} from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {existsSync, symlinkSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {join} from 'node:path';

const recipe = 'test ! -e .worktrees/parser && test ! -L .worktrees/parser && git worktree add -b fix/parser .worktrees/parser main';
const read = path => readFileSync(path, 'utf8');

for (const path of ['global-instructions/AGENTS.md', 'branch-discipline/SKILL.md', 'README.md']) {
  test(path + ' creates the branch directly in its worktree', () => {
    const text = read(path);
    assert.doesNotMatch(text, /git (?:switch -[cC]|checkout -[bB]) /);
    assert.ok(text.includes(recipe), 'Missing the tested worktree command');
  });
}

test('the branch evaluation rejects checking out the new branch in the primary first', () => {
  const {checklist} = JSON.parse(read('evals/branch-discipline/seed.json'));
  const rule = checklist.find(point => point.id === 'BD4');
  assert.match(rule.point, /git worktree add -b/);
  assert.match(rule.point, /primary checkout/);
  assert.equal(rule.coveredBySkill, true);
});

function fixture(t) {
  mkdirSync('.artifacts', {recursive: true});
  const root = mkdtempSync(join(process.cwd(), '.artifacts', 'git fixture '));
  t.after(() => rmSync(root, {recursive: true, force: true}));
  const env = {...process.env, HOME: root, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1'};
  for (const key of execFileSync('git', ['rev-parse', '--local-env-vars'], {encoding: 'utf8'}).trim().split('\n')) {
    delete env[key];
  }
  const execute = (cwd, command, args) => execFileSync(command, args, {
    cwd, env, encoding: 'utf8', stdio: 'pipe'
  }).trim();
  const run = (cwd, ...args) => execute(cwd, 'git', args);
  const primary = join(root, 'primary');
  const git = (...args) => run(primary, ...args);
  run(root, 'init', '-b', 'main', 'source');
  const source = join(root, 'source');
  const publish = content => {
    writeFileSync(join(source, 'file'), content);
    run(source, 'add', '.');
    run(source, '-c', 'user.name=Fixture', '-c', 'user.email=test@example.invalid', 'commit', '-m', content);
  };
  writeFileSync(join(source, '.gitignore'), '.worktrees/\n');
  publish('old');
  run(root, 'clone', source, primary);
  publish('fresh');
  assert.notEqual(git('rev-parse', 'HEAD'), run(source, 'rev-parse', 'HEAD'));
  git('fetch', 'origin', '--prune');
  git('switch', 'main');
  git('merge', '--ff-only', 'origin/main');
  return {primary, git, create: () => execute(primary, 'sh', ['-c', recipe])};
}

test('a fresh branch starts at the fetched tip and leaves the primary on main', t => {
  const {git, create} = fixture(t);
  const tip = git('rev-parse', 'origin/main');
  create();
  assert.equal(git('branch', '--show-current'), 'main');
  assert.equal(git('rev-parse', 'HEAD'), tip);
  assert.equal(git('status', '--porcelain'), '');
  assert.equal(git('-C', '.worktrees/parser', 'branch', '--show-current'), 'fix/parser');
  assert.equal(git('-C', '.worktrees/parser', 'rev-parse', 'HEAD'), tip);
  assert.match(git('worktree', 'list', '--porcelain'), /branch refs\/heads\/fix\/parser/);
});

for (const collision of ['existing branch', 'occupied directory', 'dangling link', 'repeat creation']) {
  test(collision + ' preserves branches, registrations and local edits', t => {
    const {primary, git, create} = fixture(t);
    const target = join(primary, '.worktrees/parser');
    if (collision === 'existing branch') git('branch', 'fix/parser', 'HEAD~1');
    if (collision === 'repeat creation') create();
    if (collision === 'occupied directory') mkdirSync(target, {recursive: true});
    if (collision === 'dangling link') {
      mkdirSync(join(primary, '.worktrees'));
      symlinkSync('missing', target);
    }
    const hasFiles = collision === 'occupied directory' || collision === 'repeat creation';
    if (hasFiles) writeFileSync(join(target, 'keep'), 'saved');
    writeFileSync(join(primary, 'file'), 'staged');
    git('add', 'file');
    writeFileSync(join(primary, 'file'), 'unstaged');
    writeFileSync(join(primary, 'notes'), 'untracked');
    const snapshot = () => [
      git('branch', '--show-current'), git('show-ref'), git('worktree', 'list', '--porcelain'),
      git('diff', '--cached'), git('diff'), read(join(primary, 'notes')), git('stash', 'list')
    ];
    const before = snapshot();
    assert.throws(create, error => error.status > 0);
    assert.deepEqual(snapshot(), before);
    if (collision === 'existing branch') assert.equal(existsSync(target), false);
    if (hasFiles) assert.equal(read(join(target, 'keep')), 'saved');
  });
}
