import { createHash } from 'node:crypto';
import { mkdirSync,readFileSync,writeFileSync,existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { resolve,join } from 'node:path';
import { fileURLToPath } from 'node:url';
const checksums={
 'darwin_arm64':'b40ab0ae55c505963e365f271a8d3846efbc170aa17f2607f13df610a9aeb6a5',
 'darwin_x64':'dfe101a4db2255fc85120ac7f3d25e4342c3c20cf749f2c20a18081af1952709',
 'linux_arm64':'e4a487ee7ccd7d3a7f7ec08657610aa3606637dab924210b3aee62570fb4b080',
 'linux_x64':'551f6fc83ea457d62a0d98237cbad105af8d557003051f41f3e7ca7b3f2470eb',
};
export function archiveSpec(platform=process.platform,arch=process.arch) {
 const key=`${platform}_${arch}`;
 if(!checksums[key])throw Error('Unsupported Gitleaks platform');
 return {url:`https://github.com/gitleaks/gitleaks/releases/download/v8.30.1/gitleaks_8.30.1_${key}.tar.gz`,sha256:checksums[key]};
}
export function verifyArchive(bytes,expected) {
 if(createHash('sha256').update(bytes).digest('hex')!==expected)throw Error('Gitleaks archive checksum mismatch');
}
export async function installScanner({directory=resolve('.artifacts/gitleaks-8.30.1'),spec=archiveSpec(),download=fetch,extract=execFileSync}={}) {
 mkdirSync(directory,{recursive:true});const archive=join(directory,'archive.tar.gz');
 if(!existsSync(archive)){
  const response=await download(spec.url,{signal:AbortSignal.timeout(60000)});
  if(!response.ok)throw Error(`Gitleaks download failed: ${response.status}`);
  const bytes=Buffer.from(await response.arrayBuffer());verifyArchive(bytes,spec.sha256);writeFileSync(archive,bytes);
 }
 verifyArchive(readFileSync(archive),spec.sha256);
 extract('tar',['-xzf',archive,'-C',directory,'gitleaks']);
 return join(directory,'gitleaks');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))console.log(await installScanner());
