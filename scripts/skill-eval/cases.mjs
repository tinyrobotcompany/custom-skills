import {readdirSync, readFileSync} from 'node:fs';
import {join} from 'node:path';

export const NAME = /^[a-z0-9][a-z0-9_-]*$/;
const text = value => typeof value === 'string' && value.trim().length > 0;
function keys(value, expected) {
  if (!value || Array.isArray(value) || typeof value !== 'object' ||
      Object.keys(value).sort().join() !== [...expected].sort().join()) throw Error('Unexpected or missing properties');
}
export function validateCase(value) {
  keys(value, ['task', 'checklist']);
  if (!text(value.task) || !Array.isArray(value.checklist) || !value.checklist.length) throw Error('Task and nonempty checklist required');
  const ids = new Set();
  for (const point of value.checklist) {
    keys(point, ['id', 'point', 'authority', 'coveredBySkill']);
    if (!text(point.id) || !NAME.test(point.id.toLowerCase()) || ids.has(point.id) || !text(point.point) ||
        !text(point.authority) || typeof point.coveredBySkill !== 'boolean') throw Error('Invalid checklist point');
    // Syntax checks cannot establish whether the citation supports the claim; author review still must.
    if (/SKILL\.md|cross-skill-standards/i.test(point.authority) ||
        !/https:\/\/|AGENTS\.md|CLAUDE\.md|GDPR|Directive |Fowler|Feathers|Martin,|Meyer,/i.test(point.authority)) throw Error('Outside authority required');
    ids.add(point.id);
  }
  return value;
}
export function loadCases(root, skill) {
  if (!NAME.test(skill)) throw Error('Invalid skill name');
  const directory = join(root, skill);
  const files = readdirSync(directory).filter(name => name.endsWith('.json')).sort();
  if (!files.length) throw Error('No evaluation cases');
  return files.map(file => {
    const id = file.slice(0, -5);
    if (!NAME.test(id)) throw Error('Invalid case filename');
    return {id, ...validateCase(JSON.parse(readFileSync(join(directory, file), 'utf8')))};
  });
}
export function validateLibrary(root) {
  const skills = readdirSync(root, {withFileTypes:true}).filter(entry => entry.isDirectory());
  if (!skills.length) throw Error('No evaluation skills');
  return skills.flatMap(entry => loadCases(root, entry.name));
}
export function strictSchema(schema) {
  const result = structuredClone(schema);
  if (result.type === 'object') {
    result.additionalProperties = false;
    result.required = Object.keys(result.properties);
    for (const key of result.required) result.properties[key] = strictSchema(result.properties[key]);
  } else if (result.type === 'array') result.items = strictSchema(result.items);
  return result;
}
const rating = {type:'string', enum:['met', 'partial', 'missed']};
const strings = {type:'array', items:{type:'string'}};
export const judgeSchema = strictSchema({type:'object', properties:{
  points:{type:'array', items:{type:'object', properties:{id:{type:'string'}, X:rating, Y:rating, reason:{type:'string'}}}},
  wrongOrHarmfulX:strings, wrongOrHarmfulY:strings,
  overallX:{type:'integer', minimum:1, maximum:5}, overallY:{type:'integer', minimum:1, maximum:5},
}});
export function validateJudge(value, testCase) {
  keys(value, Object.keys(judgeSchema.properties));
  const wanted = new Set(testCase.checklist.map(point => point.id));
  if (!Array.isArray(value.points) || value.points.length !== wanted.size) throw Error('Judge checklist mismatch');
  for (const point of value.points) {
    keys(point, ['id','X','Y','reason']);
    if (!wanted.delete(point.id) || !rating.enum.includes(point.X) || !rating.enum.includes(point.Y) || !text(point.reason)) throw Error('Invalid judge point');
  }
  for (const side of ['X','Y']) {
    const score = value['overall'+side];
    const harms = value['wrongOrHarmful'+side];
    if (!Number.isInteger(score) || score < 1 || score > 5 || !Array.isArray(harms) || !harms.every(text)) throw Error('Invalid judge score or harms');
  }
  return value;
}
