import assert from 'node:assert/strict';
import {mkdtempSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {test} from 'node:test';
import {extract,main,parsePlist} from './plist-tool.mjs';

const wrap=body=>`<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
${body}
</plist>
`;
const agent=wrap(`<dict>
  <key>Label</key><string>local.example</string>
  <key>ProgramArguments</key><array><string>/bin/bash</string><string>R&amp;D &lt;home&gt; &#38; &#x26;</string></array>
  <key>StartInterval</key><integer>900</integer>
  <key>RunAtLoad</key><true/>
  <key>Disabled</key><false/>
  <key>Nice</key><real>1.5</real>
  <key>StartCalendarInterval</key><dict><key>Day</key><integer>1</integer></dict>
  <key>EnvironmentVariables</key><dict><key>CUSTOM_SKILLS_SYNC_MODE</key><string>poll</string></dict>
  <key>Empty</key><string/>
</dict>`);

test('parses a LaunchAgent plist into plain values and decodes entities',()=>{
 const value=parsePlist(agent);
 assert.equal(value.Label,'local.example');
 assert.deepEqual(value.ProgramArguments,['/bin/bash','R&D <home> & &']);
 assert.equal(value.StartInterval,900);
 assert.equal(value.RunAtLoad,true);
 assert.equal(value.Disabled,false);
 assert.equal(value.Nice,1.5);
 assert.equal(value.Empty,'');
});

test('extracts dotted key paths like plutil -extract KEY raw',()=>{
 const value=parsePlist(agent);
 assert.equal(extract(value,'StartInterval'),'900');
 assert.equal(extract(value,'RunAtLoad'),'true');
 assert.equal(extract(value,'StartCalendarInterval.Day'),'1');
 assert.equal(extract(value,'EnvironmentVariables.CUSTOM_SKILLS_SYNC_MODE'),'poll');
 assert.equal(extract(value,'ProgramArguments.1'),'R&D <home> & &');
 assert.equal(extract(value,'StartCalendarInterval'),undefined,'a dictionary has no raw value');
 assert.equal(extract(value,'Missing.Key'),undefined);
 assert.equal(extract(value,'ProgramArguments.9'),undefined);
});

for(const [name,text] of [
 ['an unescaped ampersand',wrap('<dict><key>A</key><string>R&D</string></dict>')],
 ['an unknown entity',wrap('<dict><key>A</key><string>&nbsp;</string></dict>')],
 ['an unescaped less-than sign',wrap('<dict><key>A</key><string>a < b</string></dict>')],
 ['a mismatched closing tag',wrap('<dict><key>A</key><string>x</integer></dict>')],
 ['a key without a value',wrap('<dict><key>A</key></dict>')],
 ['a value without a key',wrap('<dict><string>x</string></dict>')],
 ['a non-integer integer',wrap('<dict><key>A</key><integer>9x</integer></dict>')],
 ['an unknown element',wrap('<dict><key>A</key><thing/></dict>')],
 ['text outside elements',wrap('<dict>stray<key>A</key><true/></dict>')],
 ['a missing plist root','<dict><key>A</key><true/></dict>'],
 ['two root values',wrap('<true/><false/>')],
 ['trailing content',wrap('<true/>')+'<extra/>'],
 ['an unterminated document',wrap('<dict><key>A</key><string>x').replace('</plist>\n','')],
 ['a duplicate key',wrap('<dict><key>A</key><true/><key>A</key><false/></dict>')],
])test(`rejects ${name}`,()=>assert.throws(()=>parsePlist(text)));

test('command line: lint and extract mirror plutil exit codes and output',()=>{
 const dir=mkdtempSync(join(process.env.TMPDIR??'.artifacts','plist-'));
 const good=join(dir,'good.plist'),bad=join(dir,'bad.plist');
 writeFileSync(good,agent);writeFileSync(bad,wrap('<dict><key>A</key><string>R&D</string></dict>'));
 const out=[],err=[];const io={stdout:s=>out.push(s),stderr:s=>err.push(s)};
 assert.equal(main(['lint',good],io),0);
 assert.equal(main(['lint',bad],io),1);
 assert.match(err.join(''),/bad\.plist/);
 assert.equal(main(['extract','StartInterval',good],io),0);
 assert.equal(out.at(-1),'900\n');
 assert.equal(main(['extract','Nope',good],io),1);
 assert.equal(main(['extract','A',bad],io),1);
 assert.equal(main(['has','StartCalendarInterval',good],io),0,'a dictionary key exists');
 assert.equal(main(['has','StartCalendarInterval.Day',good],io),0);
 assert.equal(main(['has','StartInterval.Nope',good],io),1);
 assert.equal(main(['has','Missing',good],io),1);
 assert.equal(main(['has','Missing'],io),2);
 assert.equal(main(['frobnicate'],io),2);
 assert.equal(main(['lint',join(dir,'missing.plist')],io),1);
});

test('keys such as __proto__ are stored as plain keys and duplicates are still rejected',()=>{
 const value=parsePlist(wrap('<dict><key>__proto__</key><string>x</string><key>constructor</key><true/></dict>'));
 assert.equal(extract(value,'__proto__'),'x');
 assert.equal(extract(value,'constructor'),'true');
 assert.equal(extract(parsePlist(wrap('<dict/>')),'constructor'),undefined);
 assert.throws(()=>parsePlist(wrap('<dict><key>__proto__</key><true/><key>__proto__</key><false/></dict>')),/duplicate key/);
});
