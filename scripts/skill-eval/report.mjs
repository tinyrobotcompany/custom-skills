const fixed = value => value === null ? '—' : value.toFixed(2);
const signed = value => value === null ? '—' : `${value >= 0 ? '+' : ''}${fixed(value)}`;
const safe = value => String(value).replaceAll('|','\\|').replaceAll('\n',' ');
const tokens = u => u ? `${Math.round(u.input)} / ${Math.round(u.cachedInput)} / ${Math.round(u.output)}` : '—';
const engineName = value => value === 'claude' ? 'Claude' : 'Codex';
export function report(summary) {
  const lines = [
    `# Skill evaluation (${engineName(summary.engine)} answers; ${engineName(summary.judgeEngine)} judge)`, '',
    '| Skill | Valid pairs | With skill | Without | Difference | Won / tied / lost | Overall with / without | Verdict |',
    '|---|---:|---:|---:|---:|---|---|---|',
    `| ${summary.skill} | ${summary.validRuns} | ${fixed(summary.skillPoints)} / ${fixed(summary.maxPoints)} | ${fixed(summary.baselinePoints)} | ${signed(summary.delta)} | ${summary.wins} / ${summary.ties} / ${summary.losses} | ${fixed(summary.skillOverall)} / ${fixed(summary.baselineOverall)} | ${summary.verdict} |`, '',
    `Invalid runs: ${summary.invalidRuns}. ${summary.complete ? 'Every case has a valid pair.' : 'Incomplete case coverage; no skill-level verdict.'}`, '',
    ...(summary.usage ? [`Mean tokens per call (input / cached / output): ${['baseline','skill','judge'].map(role => `${role} ${tokens(summary.usage[role])}`).join('; ')}. Calls without usage data: ${summary.missingUsage}. Recovered transient errors: ${summary.transientErrors}.`, ''] : []),
    'Points: met = 1, partial = 0.5, missed = 0. A run is one case/repetition pair. Averages weight valid pairs equally; checklist lengths may differ.', '',
    '## Per-point differences', '', '| Case / point | With | Without | Difference |', '|---|---:|---:|---:|',
    ...summary.points.map(point => `| ${point.id} | ${fixed(point.skill)} | ${fixed(point.baseline)} | ${signed(point.delta)} |`), '',
    '## Runs and wrong or harmful content', '',
  ];
  for (const run of summary.runs) {
    lines.push(`- ${run.caseId}, run ${run.run}: with ${run.skillPoints}/${run.maxPoints}; without ${run.baselinePoints}/${run.maxPoints}; overall ${run.skillOverall}/${run.baselineOverall}.`,
      `  - Wrong or harmful with: ${run.skillWrong.map(safe).join('; ') || 'none reported'}. Without: ${run.baselineWrong.map(safe).join('; ') || 'none reported'}.`);
  }
  for (const invalid of summary.invalid) lines.push(`- Invalid ${invalid.caseId}, run ${invalid.run}: ${safe(invalid.reason)}.`);
  lines.push('', 'Explicit loading only; not a trigger test. Small samples and an automated judge are not independent validation. Results apply only to the recorded answer engine and environment; do not generalize to another agent. Global instructions remain part of the environment.');
  return lines.join('\n')+'\n';
}
export function compare(before, after) {
  if((before.engine??'codex')!==(after.engine??'codex') || (before.judgeEngine??'codex')!==(after.judgeEngine??'codex'))throw Error('Compare requires the same answer and judge engines');
  for(const key of ['model','judgeModel','effort','judgeEffort','runtimeVersions']){
    const identity=value=>JSON.stringify(key==='runtimeVersions'&&value?Object.entries(value).sort():value??null);
    if(identity(before[key])!==identity(after[key]))throw Error('Runtime identity changed: '+key);
  }
  if (before.skill !== after.skill || JSON.stringify(before.caseIds) !== JSON.stringify(after.caseIds)) throw Error('Compare requires the same skill and case IDs');
  if (before.caseHash && after.caseHash && before.caseHash !== after.caseHash) throw Error('Cases changed; scores are not comparable');
  const metrics = [['With skill',before.skillPoints,after.skillPoints],['Without skill',before.baselinePoints,after.baselinePoints],['Skill advantage',before.delta,after.delta],['Overall with',before.skillOverall,after.skillOverall],['Overall without',before.baselineOverall,after.baselineOverall]];
  return [`# Before / after: ${before.skill}`, '', '| Metric | Before | After | Change |','|---|---:|---:|---:|',
    ...metrics.map(([name,a,b]) => `| ${name} | ${fixed(a)} | ${fixed(b)} | ${a === null || b === null ? '—' : signed(b-a)} |`),
    `| Valid / invalid runs | ${before.validRuns} / ${before.invalidRuns} | ${after.validRuns} / ${after.invalidRuns} | — |`,
    `| Verdict | ${before.verdict} | ${after.verdict} | — |`, '',
    'Independent samples, not paired before/after trials; changing runtime or global instructions can confound the comparison.'].join('\n')+'\n';
}
