import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { buildSecurityPlugin } from '../build-security-plugin.mjs';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const skills = ['ethical-hacking', 'eu-ai-act-compliance-review', 'gdpr-compliance-review'];
const artifacts = join(repositoryRoot, '.artifacts');
mkdirSync(artifacts, { recursive: true });

function fixture(t) {
  const root = mkdtempSync(join(artifacts, 'plugin-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const name of [...skills, 'LICENSE', 'plugins/security-and-compliance']) {
    cpSync(join(repositoryRoot, name), join(root, name), { recursive: true });
  }
  return root;
}

function json(path) { return JSON.parse(readFileSync(path, 'utf8')); }

function compareTree(source, destination) {
  assert.deepEqual(readdirSync(destination).sort(), readdirSync(source).sort());
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const from = join(source, entry.name);
    const to = join(destination, entry.name);
    if (entry.isDirectory()) compareTree(from, to);
    else assert.deepEqual(readFileSync(to), readFileSync(from));
  }
}

test('packages exactly the three complete skills with both native manifests and local marketplaces', (t) => {
  const root = fixture(t);
  const output = buildSecurityPlugin(root);
  const plugin = join(output, 'security-and-compliance');
  assert.deepEqual(readdirSync(join(plugin, 'skills')).sort(), skills);
  for (const skill of skills) compareTree(join(root, skill), join(plugin, 'skills', skill));
  const portable = json(join(plugin, 'plugin.json'));
  assert.equal(portable.name, 'security-and-compliance');
  assert.match(portable.$schema, /agent-plugins/);
  for (const host of ['claude', 'codex']) {
    const manifest = json(join(plugin, `.${host}-plugin/plugin.json`));
    assert.equal(manifest.name, portable.name);
    assert.equal(manifest.version, portable.version);
    assert.equal(manifest.skills, './skills/');
  }
  for (const path of ['.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json']) {
    const catalog = json(join(output, path));
    assert.equal(catalog.plugins.length, 1);
    if (path.startsWith('.claude-plugin')) assert.ok(catalog.description?.length > 0);
    assert.equal(catalog.plugins[0].name, portable.name);
  }
  assert.deepEqual(readFileSync(join(plugin, 'LICENSE')), readFileSync(join(root, 'LICENSE')));
  assert.equal(existsSync(join(plugin, 'global-instructions')), false);
  assert.equal(existsSync(join(plugin, '.mcp.json')), false);
});

test('each build is fresh, preserves old builds and reflects source edits', (t) => {
  const root = fixture(t);
  const first = buildSecurityPlugin(root);
  const file = 'gdpr-compliance-review/references/sources.md';
  writeFileSync(join(root, file), 'Updated source\n');
  const second = buildSecurityPlugin(root);
  assert.notEqual(first, second);
  assert.notEqual(readFileSync(join(first, 'security-and-compliance/skills', file), 'utf8'), 'Updated source\n');
  assert.equal(readFileSync(join(second, 'security-and-compliance/skills', file), 'utf8'), 'Updated source\n');
});

test('missing skill content fails before emitting an installable package', (t) => {
  const root = fixture(t);
  rmSync(join(root, skills[0], 'SKILL.md'));
  assert.throws(() => buildSecurityPlugin(root), /SKILL.md/);
  assert.equal(existsSync(join(root, '.artifacts')), false);
});

test('skills-only Codex package includes required auth timing policy without account integrations',t=>{
 const output=buildSecurityPlugin(fixture(t));
 const plugin=join(output,'security-and-compliance');
 const catalog=json(join(output,'.agents/plugins/marketplace.json'));
 // OpenAI's Marketplace metadata contract requires authentication; this controls
 // timing for integrations, not whether a skills-only package gains an account.
 assert.deepEqual(catalog.plugins[0].policy,{installation:'AVAILABLE',authentication:'ON_INSTALL'});
 assert.equal(catalog.plugins[0].category,'Productivity');
 for(const path of ['mcp.json','.mcp.json','.app.json'])assert.equal(existsSync(join(plugin,path)),false);
 for(const path of ['plugin.json','.codex-plugin/plugin.json']){
  const manifest=json(join(plugin,path));
  for(const key of ['mcpServers','apps','auth','authentication'])assert.equal(manifest[key],undefined);
 }
});

test('missing required reference fails the local build before emitting a marketplace',t=>{
 const root=fixture(t);
 rmSync(join(root,'ethical-hacking/references/sources.md'));
 assert.throws(()=>buildSecurityPlugin(root),/sources.md/);
 assert.equal(existsSync(join(root,'.artifacts')),false);
});
