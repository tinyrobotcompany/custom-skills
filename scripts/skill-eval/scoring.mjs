export const THRESHOLDS = Object.freeze({clearDelta:1, clearWinFraction:2/3, clearMinimumRuns:3, marginalDelta:0.25, negativeDelta:-0.25});
const POINTS = Object.freeze({met:1, partial:0.5, missed:0});
const average = values => values.length ? values.reduce((sum, value) => sum + value, 0) / values.length : null;
export function assignment(run) {
  if (!Number.isInteger(run) || run < 1) throw Error('Run must be a positive integer');
  return run % 2 ? {X:'skill',Y:'baseline'} : {X:'baseline',Y:'skill'};
}
export function decode(judge, key, caseId, run) {
  if (!['skill','baseline'].includes(key.X) || key.Y === key.X || !['skill','baseline'].includes(key.Y)) throw Error('Invalid blinding key');
  const skill = key.X === 'skill' ? 'X' : 'Y';
  const baseline = skill === 'X' ? 'Y' : 'X';
  const points = judge.points.map(point => ({id:point.id, skill:POINTS[point[skill]], baseline:POINTS[point[baseline]], reason:point.reason}));
  return {caseId, run, points, maxPoints:points.length,
    skillPoints:points.reduce((sum,p) => sum+p.skill,0), baselinePoints:points.reduce((sum,p) => sum+p.baseline,0),
    skillOverall:judge['overall'+skill], baselineOverall:judge['overall'+baseline],
    skillWrong:judge['wrongOrHarmful'+skill], baselineWrong:judge['wrongOrHarmful'+baseline]};
}
export function verdict(delta, wins, runs) {
  if (!runs) return 'not measured';
  if (delta >= THRESHOLDS.clearDelta && runs >= THRESHOLDS.clearMinimumRuns && wins >= Math.ceil(runs * THRESHOLDS.clearWinFraction)) return 'clear';
  if (delta > THRESHOLDS.marginalDelta) return 'marginal';
  if (delta < THRESHOLDS.negativeDelta) return 'negative';
  return 'none';
}
export function summarize(skill, runs, invalid, caseIds) {
  const skillPoints = average(runs.map(run => run.skillPoints));
  const baselinePoints = average(runs.map(run => run.baselinePoints));
  const delta = runs.length ? skillPoints - baselinePoints : null;
  const wins = runs.filter(run => run.skillPoints > run.baselinePoints).length;
  const losses = runs.filter(run => run.skillPoints < run.baselinePoints).length;
  const groups = new Map();
  for (const run of runs) for (const point of run.points) {
    const key = `${run.caseId}/${point.id}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(point);
  }
  const points = [...groups].map(([id, values]) => {
    const withSkill = average(values.map(p => p.skill));
    const without = average(values.map(p => p.baseline));
    return {id, skill:withSkill, baseline:without, delta:withSkill-without};
  });
  const complete = caseIds.every(id => runs.some(run => run.caseId === id));
  return {skill, validRuns:runs.length, invalidRuns:invalid.length, skillPoints, baselinePoints, delta, wins,
    ties:runs.length-wins-losses, losses, maxPoints:average(runs.map(run => run.maxPoints)),
    skillOverall:average(runs.map(run => run.skillOverall)), baselineOverall:average(runs.map(run => run.baselineOverall)),
    verdict:complete ? verdict(delta,wins,runs.length) : 'not measured', complete, points, runs, invalid, caseIds};
}
