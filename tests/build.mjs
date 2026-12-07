import assert from 'node:assert/strict';
import {readFile,mkdtemp,writeFile,rm} from 'node:fs/promises';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createHash} from 'node:crypto';
import {crc32 as nativeCrc32} from 'node:zlib';
import {zipStore} from '../scripts/archive.mjs';
import {printWorkerZip,PRINT_WORKER_FILES} from '../scripts/build-inputs.mjs';

function unzipStored(bytes){
 const entries=new Map(),end=bytes.length-22;assert.equal(bytes.readUInt32LE(end),0x06054b50);
 const count=bytes.readUInt16LE(end+10),central=bytes.readUInt32LE(end+16);let pos=central;
 for(let i=0;i<count;i++){
  assert.equal(bytes.readUInt32LE(pos),0x02014b50);assert.equal(bytes.readUInt16LE(pos+10),0);
  const size=bytes.readUInt32LE(pos+24),nameSize=bytes.readUInt16LE(pos+28),local=bytes.readUInt32LE(pos+42),name=bytes.subarray(pos+46,pos+46+nameSize).toString('utf8');
  assert.equal(bytes.readUInt32LE(local),0x04034b50);assert.equal(bytes.readUInt16LE(local+6),0x800);assert.equal(bytes.readUInt16LE(local+12),0x2821);
  const dataStart=local+30+bytes.readUInt16LE(local+26)+bytes.readUInt16LE(local+28),data=bytes.subarray(dataStart,dataStart+size);
  assert.equal(bytes.readUInt32LE(pos+16),nativeCrc32(data));assert.equal(bytes.readUInt32LE(local+14),nativeCrc32(data));assert(!entries.has(name));entries.set(name,data);pos+=46+nameSize+bytes.readUInt16LE(pos+30)+bytes.readUInt16LE(pos+32);
 }
 assert.equal(pos,end);return entries;
}
const fixture=await mkdtemp(join(tmpdir(),'deka-build-test-'));
try{
 for(const name of [...PRINT_WORKER_FILES,'.env','Thumbs.db'])await writeFile(join(fixture,name),'fixture '+name);
 const one=await printWorkerZip(fixture),two=await printWorkerZip(fixture);assert.deepEqual(one,two);
 const unpacked=unzipStored(one);assert.deepEqual([...unpacked.keys()].sort(),[...PRINT_WORKER_FILES].sort());
 for(const name of PRINT_WORKER_FILES)assert.equal(unpacked.get(name).toString(),'fixture '+name);
 for(const name of ['../escape','/absolute','C:/secret','a\\b','a/./b','a//b','bad\0name'])assert.throws(()=>zipStore([{name,bytes:Buffer.from('x')}]));
 assert.throws(()=>zipStore([{name:'same',bytes:[]},{name:'same',bytes:[]}]));
 const unicode=unzipStored(zipStore([{name:'Vật liệu.txt',bytes:Buffer.from('Gỗ óc chó')}]));assert.equal(unicode.get('Vật liệu.txt').toString(),'Gỗ óc chó');
}finally{await rm(fixture,{recursive:true,force:true});}
const root=new URL('../',import.meta.url),source=await readFile(new URL('dist/server/index.js',root),'utf8'),manifest=JSON.parse(await readFile(new URL('dist/build-manifest.json',root),'utf8'));
const staticFiles=JSON.parse(source.split('\n')[0].slice('const STATIC_FILES='.length,-1)),sha=bytes=>createHash('sha256').update(bytes).digest('hex');
assert.equal(manifest.schema,'deka-build-v1');assert.equal(manifest.workerSha256,sha(source));
assert.deepEqual(Object.keys(manifest.assets).sort(),Object.keys(staticFiles).sort());
const worker=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
for(const [path,body] of Object.entries(staticFiles)){
 assert.equal(manifest.assets[path],sha(body));const response=await worker.fetch(new Request('https://deka.test'+path),{},{});assert.equal(response.status,200,path);assert.equal(await response.text(),body,path);
 if(path.endsWith('.js'))assert.match(response.headers.get('content-type'),/^text\/javascript/);
 if(path.endsWith('.css'))assert.match(response.headers.get('content-type'),/^text\/css/);
}
for(const match of staticFiles['/index.html'].matchAll(/(?:src|href)=["']([^"']+)["']/g))if(!/^(?:https?:|data:|#)/.test(match[1]))assert.equal((await worker.fetch(new Request(new URL(match[1],'https://deka.test')),{},{})).status,200,'Missing HTML dependency '+match[1]);
for(const [path,body] of Object.entries(staticFiles).filter(([path])=>path.endsWith('.js')))for(const match of body.matchAll(/(?:from\s*|import\s*\()\s*['"]([^'"]+)['"]/g))if(match[1].startsWith('.')||match[1].startsWith('/'))assert(staticFiles[new URL(match[1],'https://deka.test'+path).pathname]!==undefined,'Missing JS dependency '+match[1]);
for(const route of ['/', '/xuong-in/']){const page=await worker.fetch(new Request('https://deka.test'+route),{},{});assert.equal(page.status,200);const html=await page.text();assert(html.includes('demo-core.js'));assert(!html.includes('sigCriticPanel'));assert(!html.includes('pipeRun'));assert(!html.includes('connectionDialog'));}assert((await (await worker.fetch(new Request('https://deka.test/production/'),{},{})).text()).includes('signature-core.js'));
const download=await worker.fetch(new Request('https://deka.test/downloads/print-worker.zip'),{},{});assert.equal(download.headers.get('content-type'),'application/zip');const zip=Buffer.from(await download.arrayBuffer());assert.equal(sha(zip),manifest.printWorkerSha256);const entries=unzipStored(zip);assert.deepEqual([...entries.keys()].sort(),[...PRINT_WORKER_FILES].sort());for(const name of PRINT_WORKER_FILES)assert.deepEqual(entries.get(name),await readFile(new URL('print-worker/'+name,root)));
assert.equal((await worker.fetch(new Request('https://deka.test/does-not-exist'),{},{})).status,404);
console.log('PASS: deterministic standalone build, independent ZIP CRC/directory/read-back, worker allowlist, checksums, routes and static/module dependencies');
