export function securityPackage() {
 const manifest={name:'security-and-compliance',version:'0.1.0',description:'Assessment skills'};
 const files={'plugin.json':JSON.stringify(manifest),'README.md':'Package instructions','LICENSE':'MIT'};
 for(const host of ['claude','codex'])files[`.${host}-plugin/plugin.json`]=JSON.stringify({...manifest,skills:'./skills/'});
 const references={
  'ethical-hacking':['sources','ai-security','attack-coverage'],
  'eu-ai-act-compliance-review':['sources','assessment','classification','coverage'],
  'gdpr-compliance-review':['sources','assessment','coverage'],
 };
 for(const [skill,names] of Object.entries(references)){
  files[`skills/${skill}/SKILL.md`]=`# ${skill}`;
  for(const name of names)files[`skills/${skill}/references/${name}.md`]=`# ${name}`;
 }
 return files;
}
