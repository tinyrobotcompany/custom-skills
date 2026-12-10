import {pluginSkills,validatePluginSkills,readPackage} from './plugin-content.mjs';
import { accessSync, cpSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, `${JSON.stringify(value, null, 2)}\n`);
}

export function buildSecurityPlugin(root = repositoryRoot) {
  return buildPlugin('security-and-compliance',root);
}

export function buildPlugin(name,root = repositoryRoot) {
  // Validate identity before using it as a path.
  pluginSkills(name,'0.1.0');
  const metadataRoot = join(root, 'plugins',name);
  const manifest = JSON.parse(readFileSync(join(metadataRoot, 'plugin.json'), 'utf8'));
  if(manifest.name!==name)throw Error('Plugin identity does not match its directory');
  const skillNames=pluginSkills(name,manifest.version);
  // Check required inputs before exposing a marketplace to either host.
  const skillFiles=Object.assign({},...skillNames.map(skill=>readPackage(join(root,skill),`skills/${skill}/`)));
  validatePluginSkills(skillFiles,name,manifest.version);
  accessSync(join(root, 'LICENSE'));
  accessSync(join(metadataRoot, 'README.md'));

  const artifacts = join(root, '.artifacts');
  mkdirSync(artifacts, { recursive: true });
  const output = mkdtempSync(join(artifacts, name+'-'));
  const plugin = join(output, name);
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
    name: name==='security-and-compliance'?'tinyrobot-security-compliance':'tinyrobot-'+name,
    owner: { name: 'Tiny Robot Company' },
    description: manifest.description,
    plugins: [{ name: manifest.name, source: './'+name, description: manifest.description }],
  };
  writeJson(join(output, '.claude-plugin/marketplace.json'), catalog);
  writeJson(join(output, '.agents/plugins/marketplace.json'), {
    name: catalog.name,
    interface: { displayName: name==='security-and-compliance'?'Tiny Robot Security and Compliance':'Tiny Robot '+name },
    plugins: [{
      name: manifest.name,
      source: { source: 'local', path: './'+name },
      policy: { installation: 'AVAILABLE', authentication: 'ON_INSTALL' },
      category: 'Productivity',
    }],
  });
  return output;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(buildPlugin(process.argv[2]??'security-and-compliance'));
}
