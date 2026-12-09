import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createHash } from 'node:crypto';
import { archiveSpec, verifyArchive } from '../security-tools.mjs';

test('pins supported official archives and rejects other platforms',()=>{
 for(const platform of ['darwin','linux'])for(const arch of ['arm64','x64']){
  const spec=archiveSpec(platform,arch);assert.match(spec.url,/^https:\/\/github.com\/gitleaks\/gitleaks\/releases\/download\/v8.30.1\//);assert.match(spec.sha256,/^[a-f0-9]{64}$/);
 }
 assert.throws(()=>archiveSpec('unknown','arm64'));
});
test('archive checksum mismatch fails closed before extraction',()=>{
 const data=Buffer.from('fixture');verifyArchive(data,createHash('sha256').update(data).digest('hex'));
 assert.throws(()=>verifyArchive(data,'0'.repeat(64)),/checksum/);
});

test('installer validates new and cached archives and fails failed downloads',async t=>{
 const {mkdirSync,mkdtempSync,writeFileSync,rmSync}=await import('node:fs');
 const {resolve,join}=await import('node:path');const {installScanner}=await import('../security-tools.mjs');
 mkdirSync('.artifacts',{recursive:true});const directory=mkdtempSync(resolve('.artifacts/scanner-test-'));t.after(()=>rmSync(directory,{recursive:true,force:true}));
 const bytes=Buffer.from('test archive');const spec={url:'https://example.invalid',sha256:createHash('sha256').update(bytes).digest('hex')};let downloads=0,extracts=0;
 const args={directory,spec,download:async()=>{downloads++;return new Response(bytes);},extract:()=>extracts++};
 assert.equal(await installScanner(args),join(directory,'gitleaks'));await installScanner(args);assert.equal(downloads,1);assert.equal(extracts,2);
 writeFileSync(join(directory,'archive.tar.gz'),'tampered');await assert.rejects(installScanner(args),/checksum/);assert.equal(extracts,2);
 await assert.rejects(installScanner({...args,directory:join(directory,'failure'),download:async()=>new Response('',{status:503})}),/download failed/);
});
