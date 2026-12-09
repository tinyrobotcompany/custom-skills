import assert from 'node:assert/strict';
import {test} from 'node:test';
import {mkdirSync,mkdtempSync,writeFileSync,cpSync,readdirSync,rmSync} from 'node:fs';
import {resolve,join} from 'node:path';
import {spawnSync} from 'node:child_process';

test('security scan removes its private staged-diff file after success, scanner failure or git failure',t=>{
 mkdirSync('.artifacts',{recursive:true});
 const root=mkdtempSync(resolve('.artifacts/security-cleanup-'));t.after(()=>rmSync(root,{recursive:true,force:true}));
 mkdirSync(join(root,'scripts'));mkdirSync(join(root,'bin'));
 cpSync('scripts/security.sh',join(root,'scripts/security.sh'));
 writeFileSync(join(root,'bin/node'),'#!/bin/sh\ncase "$1" in *security-tools.mjs) printf "%s/bin/scanner\\n" "$PWD";; esac\n',{mode:0o755});
 writeFileSync(join(root,'bin/git'),'#!/bin/sh\nprintf "harmless staged fixture\\n"\nexit "${GIT_TEST_STATUS:-0}"\n',{mode:0o755});
 writeFileSync(join(root,'bin/scanner'),'#!/bin/sh\nif [ "$1" = stdin ]; then cat >/dev/null; if [ -n "${SIGNAL_TEST:-}" ]; then kill -"$SIGNAL_TEST" "$PPID"; fi; exit "${SCAN_TEST_STATUS:-0}"; fi\n',{mode:0o755});
 for(const [scanner,git,expected,signal='']of [[0,0,0],[1,0,1],[0,7,7],[0,0,129,'HUP'],[0,0,130,'INT'],[0,0,143,'TERM']]){
  const result=spawnSync('sh',['scripts/security.sh'],{cwd:root,env:{...process.env,PATH:join(root,'bin')+':'+process.env.PATH,SIGNAL_TEST:signal,SCAN_TEST_STATUS:String(scanner),GIT_TEST_STATUS:String(git)},encoding:'utf8'});
  assert.equal(result.status,expected,result.stderr);
  assert.deepEqual(readdirSync(join(root,'.artifacts')),[],'Raw staged diff must not remain on disk');
 }
});
