import {requiredReferences} from './security-plugin-content.mjs';
import { accessSync, cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const skillNames = ['ethical-hacking', 'eu-ai-act-compliance-review', 'gdpr-compliance-review'];
const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

export function buildSecurityPlugin(root = repositoryRoot) {
  const metadataRoot = join(root, 'plugins/security-and-compliance');
  const manifest = JSON.parse(readFileSync(join(metadataRoot, 'plugin.json'), 'utf8'));
  // Check required inputs before exposing a marketplace to either host.
  for (const name of skillNames) {
    accessSync(join(root, name, 'SKILL.md'));
    for (const reference of requiredReferences[name]) {
      const path=join(root,name,'references',reference+'.md');
      if(!readFileSync(path,'utf8').trim())throw Error('Empty required reference: '+path);
    }
  }
  accessSync(join(root, 'LICENSE'));
  accessSync(join(metadataRoot, 'README.md'));

  const artifacts = join(root, '.artifacts');
  mkdirSync(artifacts, { recursive: true });
  const output = mkdtempSync(join(artifacts, 'security-compliance-'));
  const plugin = join(output, 'security-and-compliance');
  writeJson(join(plugin, 'plugin.json'), manifest);
  const { $schema, ...nativeManifest } = manifest;
  for (const host of ['claude', 'codex']) {
    writeJson(join(plugin, `.${host}-plugin/plugin.json`), { ...nativeManifest, skills: './skills/' });
  }
  for (const name of skillNames) {
    cpSync(join(root, name), join(plugin, 'skills', name), { recursive: true });
  }
  cpSync(join(root, 'LICENSE'), join(plugin, 'LICENSE'));
  cpSync(join(metadataRoot, 'README.md'), join(plugin, 'README.md'));

  const catalog = {
    name: 'tinyrobot-security-compliance',
    owner: { name: 'Tiny Robot Company' },
    description: manifest.description,
    plugins: [{ name: manifest.name, source: './security-and-compliance', description: manifest.description }],
  };
  writeJson(join(output, '.claude-plugin/marketplace.json'), catalog);
  writeJson(join(output, '.agents/plugins/marketplace.json'), {
    name: catalog.name,
    interface: { displayName: 'Tiny Robot Security and Compliance' },
    plugins: [{
      name: manifest.name,
      source: { source: 'local', path: './security-and-compliance' },
      policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' },
      category: 'Productivity',
    }],
  });
  return output;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(buildSecurityPlugin());
}
