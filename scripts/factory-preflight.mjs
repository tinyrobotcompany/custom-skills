import { execFileSync } from 'node:child_process';
import { lstatSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';

const blocked = reason => ({status:'blocked', reason});

function preflight([catalog, revision, ...extra], env) {
  if (!catalog || extra.length || !/^[0-9a-f]{40}$/.test(revision ?? '')) {
    return blocked('Expected a catalog checkout and a pinned 40-character commit ID');
  }
  if (!env.HOME || !env.HOME.startsWith('/')) return blocked('Missing absolute user home');
  const codex = join(env.HOME, '.codex');
  const claude = join(env.HOME, '.claude');
  if ((env.CODEX_HOME && resolve(env.CODEX_HOME) !== codex)
      || (env.CLAUDE_CONFIG_DIR && resolve(env.CLAUDE_CONFIG_DIR) !== claude)) {
    return blocked('Custom instruction home requires separate validation');
  }
  if (lstatSync(join(codex, 'AGENTS.override.md'), {throwIfNoEntry:false})) {
    return blocked('Codex instruction override present');
  }

  // Read committed objects, never the mutable checkout as the expected contents.
  const git = (...args) => execFileSync('git', ['--no-replace-objects','cat-file', ...args], {
    cwd: catalog, stdio: 'pipe', timeout: 5000,
    env: {PATH: env.PATH, GIT_NO_LAZY_FETCH: '1', GIT_TERMINAL_PROMPT: '0'},
  });
  if (git('-t', revision).toString().trim() !== 'commit') return blocked('Expected a commit');
  for (const [home, file] of [[codex,'AGENTS.md'], [claude,'CLAUDE.md']]) {
    const expected = git('blob', revision + ':global-instructions/' + file);
    const path = join(home, file);
    if (!statSync(path).isFile() || !readFileSync(path).equals(expected)) {
      return blocked(file + ' differs from the approved revision');
    }
    const rules = expected.toString('utf8');
    const marker = file === 'CLAUDE.md' ? '## Switchboard Factory' : '**Behaviour matrix.**';
    if (!rules.includes(marker)) return blocked(file + ' predates the Factory assurance rules');

    if (file === 'CLAUDE.md' && !rules.split('\n').includes('@~/.codex/AGENTS.md')) {
      return blocked('Missing shared instruction import');
    }
  }
  return {status:'ready', revision};
}

let result;
try {
  result = preflight(process.argv.slice(2), process.env);
} catch {
  result = blocked('Cannot read the approved commit or installed instructions');
}
console.log(JSON.stringify(result));
process.exitCode = result.status === 'ready' ? 0 : 1;
