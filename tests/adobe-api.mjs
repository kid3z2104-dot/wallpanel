import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const src=await readFile(new URL('../dist/server/index.js',import.meta.url),'utf8');
const worker=(await import('data:text/javascript;base64,'+Buffer.from(src).toString('base64'))).default;
class Bucket {
 constructor(){this.store=new Map();}
 async put(key,value,options={}){if(options.onlyIf?.etagDoesNotMatch==='*'&&this.store.has(key))return null;const blob=new Blob([value instanceof ReadableStream?await new Response(value).arrayBuffer():value]);this.store.set(key,{blob,options});return{etag:'e'};}
 async get(key){const x=this.store.get(key);return x?{body:x.blob.stream(),httpMetadata:x.options.httpMetadata,arrayBuffer:()=>x.blob.arrayBuffer(),json:async()=>JSON.parse(await x.blob.text())}:null;}
 async list({prefix}){return{objects:[...this.store.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key})),truncated:false};}
 async delete(keys){for(const key of Array.isArray(keys)?keys:[keys])this.store.delete(key);}
}
const env={BUCKET:new Bucket(),APP_ENCRYPTION_KEY:Buffer.from(crypto.getRandomValues(new Uint8Array(32))).toString('base64')};
function request(path,{method='GET',body,user='a'}={}){const headers=new Headers();if(user)headers.set('oai-authenticated-user-id',user);if(method!=='GET')headers.set('origin','https://wall.test');if(typeof body==='string')headers.set('content-type','application/json');return worker.fetch(new Request('https://wall.test'+path,{method,headers,body}),env,{});}
const saved={adobeClientId:'adobe-client',adobeClientSecret:'secret-never-echo',adobeScope:'openid,AdobeID,firefly_api,ff_apis'};
function form(id,fields={}){const f=new FormData();for(const [k,v] of Object.entries({id,provider:'adobe',kind:'generate',sourceHash:'a'.repeat(64),prompt:'Original stone and walnut studio wall',adobeModel:'image4_standard',adobeSize:'2688x1536',adobeStrength:'70',...fields}))f.append(k,v);return f;}
const oldFetch=globalThis.fetch,oldNow=Date.now;let now=oldNow(),paid=0,oauth=0,uploads=0,downloads=0,expiredOnce=false,terminal='succeeded';const jobs=new Map();Date.now=()=>now;
globalThis.fetch=async(url,opt={})=>{
 const u=String(url),h=new Headers(opt.headers);
 if(u==='https://ims-na1.adobelogin.com/ims/token/v3'){oauth++;const d=new URLSearchParams(opt.body);assert.equal(d.get('client_id'),saved.adobeClientId);assert.equal(d.get('client_secret'),saved.adobeClientSecret);assert.equal(d.get('scope'),saved.adobeScope);assert.equal(d.get('grant_type'),'client_credentials');return Response.json({access_token:'token-'+oauth,expires_in:86400});}
 if(u==='https://firefly-api.adobe.io/v2/storage/image'){uploads++;assert.equal(h.get('x-api-key'),saved.adobeClientId);assert(h.get('authorization').startsWith('Bearer token-'));assert(['image/png','image/jpeg'].includes(h.get('content-type')));assert((await new Response(opt.body).arrayBuffer()).byteLength>0);return Response.json({images:[{id:'upload-'+uploads}]});}
 if(u.startsWith('https://firefly-api.adobe.io/v3/images/')){paid++;const d=JSON.parse(opt.body);assert.equal(d.numVariations,1);assert(d.prompt.length<=1024);assert.equal(h.get('x-api-key'),saved.adobeClientId);if(u.endsWith('/generate-async')){assert.equal(h.get('x-model-version'),'image4_standard');assert.equal(d.contentClass,'photo');assert.deepEqual(d.size,{width:2688,height:1536});if(d.structure){assert.equal(d.structure.strength,70);assert(d.structure.imageReference.source.uploadId);assert(!d.structure.imageReference.image);}}else{assert(u.endsWith('/fill-async'));assert.equal(h.get('x-model-version'),null);assert(d.image.source.uploadId);assert(d.mask.source.uploadId);assert.equal(d.mask.invert,false);assert(!d.image.mask);assert.deepEqual(d.size,{width:2304,height:1792});}
 const id='urn:ff:jobs:test:'+paid,statusUrl=(d.prompt==='UNTRUSTED'?'https://evil.example':'https://firefly-epo854211.adobe.io')+'/v3/status/'+id;jobs.set(id,{polls:0});return Response.json({jobId:id,statusUrl,cancelUrl:'https://firefly-api.adobe.io/v3/cancel/'+id},{status:202});}
 if(u.startsWith('https://firefly-epo854211.adobe.io/v3/status/')){const id=u.split('/status/')[1],job=jobs.get(id);assert(job);assert(h.get('authorization').startsWith('Bearer token-'));assert.equal(h.get('x-api-key'),saved.adobeClientId);if(expiredOnce){expiredOnce=false;return Response.json({error_code:'invalid_token'},{status:401});}job.polls++;return Response.json(job.polls===1?{jobId:id,status:'running'}:{jobId:id,status:terminal,...(terminal==='succeeded'?{result:{outputs:[{image:{url:'https://cdn.adobe.example/'+encodeURIComponent(id)+'.png'}}]}}:{error_code:'generation_failed'})});}
 if(u.startsWith('https://cdn.adobe.example/')){downloads++;assert.equal(h.get('authorization'),null);assert.equal(h.get('x-api-key'),null);return new Response(new Uint8Array([137,80,78,71]),{headers:{'content-type':'image/png'}});}
 throw Error('Unexpected outbound URL '+u);
};
try {
 assert.equal((await request('/api/connections/adobe/test',{method:'POST',user:null})).status,401);
 assert.equal((await request('/api/connections/adobe/test',{method:'POST'})).status,409);
 await request('/api/settings',{method:'PUT',body:JSON.stringify(saved)});
 let r=await request('/api/connections/adobe/test',{method:'POST'}),d=await r.json();assert.equal(r.status,200);assert(d.oauth&&d.checkedAt);assert.equal(d.imageApiEntitlementVerified,false);assert.equal(paid,0);assert.equal(oauth,1);
 assert((await (await request('/api/settings')).json()).adobeOAuthCheckedAt);
 const id='adobe-generate-0001';r=await request('/api/jobs',{method:'POST',body:form(id)});d=await r.json();assert.equal(d.status,'processing');assert.equal(d.engine,'firefly-generate-v3');assert.equal(oauth,1,'Cached OAuth token should serve job submission');assert.equal(paid,1);
 assert.equal((await request('/api/jobs/'+id,{method:'DELETE'})).status,409);
 assert.equal((await request('/api/jobs/'+id,{user:'b'})).status,404);
 await request('/api/jobs',{method:'POST',body:form(id)});assert.equal(paid,1,'Idempotent paid generation');
 d=await (await request('/api/jobs/'+id)).json();assert.equal(d.status,'processing');now+=5000;expiredOnce=true;d=await (await request('/api/jobs/'+id)).json();assert.equal(d.status,'completed');assert(d.cachedAt);assert.equal(oauth,2,'401 polling refreshes OAuth once without resubmitting');assert.equal(paid,1);assert.equal(downloads,1);
 await request('/api/jobs/'+id+'/result');assert.equal(downloads,1,'Signed result should stay cached');
 const ref=form('adobe-reference-0002');ref.append('image',new Blob(['reference'],{type:'image/png'}),'ref.png');await request('/api/jobs',{method:'POST',body:ref});assert.equal(uploads,1);
 const f=form('adobe-fill-000003',{kind:'enhance',adobeSize:'2304x1792',placement:JSON.stringify({x:80,y:80,w:240,h:190,sourceW:800,sourceH:480,selection:{x:100,y:100,w:200,h:150},apiFrame:{width:2304,height:1792,x:20,y:0,w:2264,h:1792}})});f.append('image',new Blob(['source'],{type:'image/png'}),'source.png');f.append('mask',new Blob(['mask'],{type:'image/png'}),'mask.png');d=await (await request('/api/jobs',{method:'POST',body:f})).json();assert.equal(d.status,'processing');assert.equal(d.engine,'firefly-fill-v3');assert.equal(uploads,3);
 const before=paid;for(const [i,fields] of [{prompt:'x'.repeat(1025)},{adobeSize:'4000x2000'},{adobeModel:'unverified-model'},{adobeStrength:'101'},{kind:'enhance'}].entries())assert.equal((await request('/api/jobs',{method:'POST',body:form('adobe-invalid-000'+i,fields)})).status,400);assert.equal(paid,before);
 const bad=await (await request('/api/jobs',{method:'POST',body:form('adobe-untrusted-004',{prompt:'UNTRUSTED'})})).json();assert.equal(bad.status,'unknown');assert(bad.error.includes('Firefly'));assert(![...jobs.values()].some(v=>v.polls>2));
 terminal='cancelled';await request('/api/jobs/adobe-fill-000003');now+=5000;d=await (await request('/api/jobs/adobe-fill-000003')).json();assert.equal(d.status,'failed');assert(d.error.includes('cancelled'));
 for(const {blob} of env.BUCKET.store.values()){const t=await blob.text();assert(!t.includes(saved.adobeClientSecret));assert(!t.includes('Bearer token-'));}
 await request('/api/settings',{method:'PUT',body:JSON.stringify({adobeClientSecret:'replaced-secret'})});assert.equal((await (await request('/api/settings')).json()).adobeOAuthCheckedAt,null);
 console.log('PASS: Adobe OAuth-only check/encrypted settings, token cache and safe refresh, async generation/ref/fill, exact V3 fields, authenticated regional polling, no-auth signed download/cache, idempotency/isolation, cancellation and input/URL guards');
} finally {globalThis.fetch=oldFetch;Date.now=oldNow;}
