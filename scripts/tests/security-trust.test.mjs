import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdirSync,mkdtempSync,writeFileSync,cpSync,readFileSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';

test('a trusted security.sh scans the target checkout but runs only its own policy scripts',t=>{
 mkdirSync('.artifacts',{recursive:true});
 const root=mkdtempSync(resolve('.artifacts/security-trust-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 const trusted=join(root,'trusted'),target=join(root,'pr'),bin=join(root,'bin'),log=join(root,'node.log');
 for(const dir of [join(trusted,'scripts'),join(target,'scripts'),bin])mkdirSync(dir,{recursive:true});
 cpSync('scripts/security.sh',join(trusted,'scripts/security.sh'));
 writeFileSync(join(target,'scripts/security.sh'),'#!/bin/sh\nexit 0\n');
 writeFileSync(join(bin,'node'),`#!/bin/sh\nprintf '%s %s\\n' "$PWD" "$*" >> ${JSON.stringify(log)}\ncase "$1" in *security-tools.mjs) printf "%s\\n" ${JSON.stringify(join(bin,'scanner'))};; esac\n`,{mode:0o755});
 writeFileSync(join(bin,'git'),'#!/bin/sh\nexit 0\n',{mode:0o755});
 writeFileSync(join(bin,'scanner'),'#!/bin/sh\ncat >/dev/null 2>&1 || true\nexit 0\n',{mode:0o755});
 const result=spawnSync('sh',[join(trusted,'scripts/security.sh'),target],{env:{...process.env,PATH:bin+':'+process.env.PATH},encoding:'utf8'});
 assert.equal(result.status,0,result.stderr);
 const calls=readFileSync(log,'utf8').trim().split('\n');
 assert.deepEqual(calls,[
  `${target} ${join(trusted,'scripts/repository-checks.mjs')} workflows`,
  `${target} ${join(trusted,'scripts/security-tools.mjs')}`,
 ],'policy scripts must come from the trusted copy and run against the target checkout');
});
