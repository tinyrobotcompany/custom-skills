export const requiredReferences={
    'ethical-hacking':['sources','ai-security','attack-coverage'],
    'eu-ai-act-compliance-review':['sources','assessment','classification','coverage'],
    'gdpr-compliance-review':['sources','assessment','coverage'],
};
export function validateSkills(files) {
  const required=requiredReferences;
  const names=[...new Set(Object.keys(files).filter(path=>path.startsWith('skills/')).map(path=>path.split('/')[1]))].sort();
  if(JSON.stringify(names)!==JSON.stringify(Object.keys(required).sort()))throw Error('Package must contain exactly the three supported skills');
  for(const [skill,references] of Object.entries(required)){
    const paths=['skills/'+skill+'/SKILL.md',...references.map(name=>'skills/'+skill+'/references/'+name+'.md')];
    for(const path of paths)if(!files[path]?.trim())throw Error('Missing skill or reference: '+path);
  }
}
