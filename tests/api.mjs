import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../dist/server/index.js',import.meta.url),'utf8');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'))).default;
class Bucket{
 constructor(){this.store=new Map();}
 async put(key,value,options={}){if(options.onlyIf?.etagDoesNotMatch==='*'&&this.store.has(key))return null;const blob=new Blob([value instanceof ReadableStream?await new Response(value).arrayBuffer():value]);this.store.set(key,{blob,options});return{etag:crypto.randomUUID()};}
 async get(key){const item=this.store.get(key);if(!item)return null;return{body:item.blob.stream(),httpMetadata:item.options.httpMetadata,arrayBuffer:()=>item.blob.arrayBuffer(),json:async()=>JSON.parse(await item.blob.text())};}
 async list({prefix}){return{objects:[...this.store.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false};}
 async delete(keys){for(const key of Array.isArray(keys)?keys:[keys])this.store.delete(key);}
}
const env={BUCKET:new Bucket(),APP_ENCRYPTION_KEY:Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64')};
const ctx={waitUntil(){throw Error('Unexpected fire-and-forget job');}};
function request(path,{method='GET',body,headers={},user='owner-a'}={}){const h=new Headers(headers);if(user)h.set('oai-authenticated-user-id',user);if(method!=='GET')h.set('origin','https://wall.test');return worker.fetch(new Request('https://wall.test'+path,{method,headers:h,body}),env,ctx);}
let r=await request('/production/');assert.equal(r.status,200);assert((await r.text()).includes('Bàn xử lý ảnh'));
r=await request('/api/settings',{user:null});assert.equal(r.status,401);
r=await request('/api/settings');assert.deepEqual(await r.json(),{magnific:false,adobe:false,gemini:false,adobeOAuthCheckedAt:null,encrypted:true});
r=await request('/api/settings',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({magnificKey:'test-private-key'})});assert.equal(r.status,200);
assert(!JSON.stringify([...env.BUCKET.store.values()]).includes('test-private-key'));
for(const {blob} of env.BUCKET.store.values())assert(!(await blob.text()).includes('test-private-key'));
r=await request('/api/settings',{user:'owner-b'});assert.equal((await r.json()).magnific,false);
const nativeFetch=globalThis.fetch;let paidCalls=0,polls=0;
globalThis.fetch=async(url,options={})=>{
 const u=String(url);
 if(u==='https://api.magnific.com/v1/ai/image-upscaler-precision'){paidCalls++;const p=JSON.parse(options.body);assert.equal(p.sharpen,30);assert.equal(options.headers['x-magnific-api-key'],'test-private-key');return Response.json({data:{task_id:'real-provider-task',status:'CREATED'}});}
 if(u.endsWith('/real-provider-task')){polls++;return Response.json({data:{status:'COMPLETED',generated:['https://cdn.provider.example/result.png']}});}
 if(u==='https://ims-na1.adobelogin.com/ims/token/v3')return Response.json({access_token:'test-oauth-token'});
 if(u==='https://firefly-api.adobe.io/v2/storage/image')return Response.json({images:[{id:crypto.randomUUID()}]});
 if(u==='https://firefly-api.adobe.io/v3/images/fill-async'){paidCalls++;const d=JSON.parse(options.body);assert(d.mask.source.uploadId&&d.image.source.uploadId);assert(!d.image.mask);return Response.json({jobId:'adobe-task',statusUrl:'https://firefly-api.adobe.io/v3/status/adobe-task',cancelUrl:'https://firefly-api.adobe.io/v3/cancel/adobe-task'},{status:202});}
 if(u==='https://firefly-api.adobe.io/v3/status/adobe-task')return Response.json({jobId:'adobe-task',status:'succeeded',result:{outputs:[{image:{url:'https://cdn.provider.example/adobe.png'}}]}});
 throw Error('Unexpected outbound request '+url);
};
const form=(id,provider='magnific')=>{const f=new FormData();f.set('id',id);f.set('provider',provider);f.set('sourceHash','a'.repeat(64));f.set('image',new Blob(['sample'],{type:'image/png'}),'sample.png');f.set('sharpen','30');if(provider==='adobe'){f.set('mask',new Blob(['mask'],{type:'image/png'}),'mask.png');f.set('prompt','Repair wall texture');}return f;};
try{
 r=await request('/api/jobs',{method:'POST',body:form('job-first-123456')});assert.equal(r.status,202);assert.equal((await r.json()).status,'processing');
 const retries=await Promise.all(Array.from({length:3},()=>request('/api/jobs',{method:'POST',body:form('job-first-123456')})));assert(retries.every(r=>r.status===200));assert.equal(paidCalls,1);
 r=await request('/api/jobs/job-first-123456',{user:'owner-b'});assert.equal(r.status,404);
 r=await request('/api/jobs/job-first-123456');const job=await r.json();assert.equal(job.status,'completed');assert.equal(job.sourceHash,'a'.repeat(64));assert.equal(polls,1);
 r=await request('/api/settings',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({adobeClientId:'id',adobeClientSecret:'private-adobe'})});assert.equal(r.status,200);
 r=await request('/api/jobs',{method:'POST',body:form('job-adobe-123456','adobe')});assert.equal(r.status,202);assert.equal((await r.json()).status,'processing');r=await request('/api/jobs/job-adobe-123456');assert.equal((await r.json()).status,'completed');assert.equal(paidCalls,2);
 r=await request('/api/print',{method:'POST',body:new FormData()});assert.equal(r.status,503);
 r=await worker.fetch(new Request('https://wall.test/api/settings',{method:'PUT',headers:{'oai-authenticated-user-id':'owner-a','origin':'https://evil.test'},body:'{}'}),env,ctx);assert.equal(r.status,403);
 r=await request('/api/jobs/job-first-123456',{method:'DELETE'});assert.equal(r.status,200);
 r=await request('/api/jobs/job-first-123456');assert.equal(r.status,404);
 r=await request('/downloads/print-worker.zip');assert.equal(r.status,200);assert.equal(r.headers.get('content-type'),'application/zip');
}finally{globalThis.fetch=nativeFetch;}
console.log('PASS: auth, cross-owner isolation, encrypted credentials, idempotent paid submission, provider contracts, job polling/deletion, CMYK configuration gate');
