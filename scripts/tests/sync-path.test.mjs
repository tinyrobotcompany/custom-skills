import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

// The clone is ~/Projects/Applications/custom-skills; ~/Projects/Applications/skills does not exist (Simon, 2026-12-17).
// Every file that tells someone how to run the sync names the real clone.
for (const file of ['global-instructions/CLAUDE.md', 'global-instructions/AGENTS.md', 'scripts/install-local-sync.sh', 'README.md']) {
  test(`${file} runs the sync from the custom-skills clone`, () => {
    const text = readFileSync(path.join(root, file), 'utf8');
    assert.doesNotMatch(text, /~\/Projects\/Applications\/skills\//);
  });
}
