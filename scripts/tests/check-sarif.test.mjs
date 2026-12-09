import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkSarif } from '../check-sarif.mjs';

test('high security severity and missing output fail the CodeQL gate',()=>{
 const report=severity=>({runs:[{tool:{driver:{rules:[{id:'rule',properties:{'security-severity':severity}}]}},results:[{ruleId:'rule'}]}]});
 checkSarif(report('4.0'));checkSarif({runs:[{results:[]}]});
 assert.throws(()=>checkSarif(report('7.0')),/High/);
 assert.throws(()=>checkSarif({}),/SARIF/);
});
