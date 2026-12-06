const fs=require('node:fs'),assert=require('node:assert/strict'),vm=require('node:vm');
const {createCanvas,Image}=require('@napi-rs/canvas');
const values={layout:'inside',width:'400',height:'240',left:'40',right:'40',roll:'110',length:'300',overlap:'2',bleed:'.3',margin:'0',ppi:'100',labelSize:'3',labelPlace:'band',labelColor:'blend',tile:'512',aiOverlap:'64',focusX:'50',focusY:'50',exportFormat:'pdf',pdfScale:'1',colorMode:'srgb',provider:'magnific',feather:'24',wallUnit:'cm'};
const nodes={},events={};function canvas(){const c=createCanvas(1,1);c.toBlob=cb=>cb(new Blob([c.toBuffer('image/png')],{type:'image/png'}));c.classList={toggle(){},add(){},remove(){}};c.addEventListener=()=>{};return c;}
function el(id){if(nodes[id])return nodes[id];const e=['editor','preview','assemblyCanvas'].includes(id)?canvas():{};return nodes[id]=Object.assign(e,{value:values[id]||'',hidden:false,checked:true,disabled:false,addEventListener(){},classList:{toggle(){},add(){},remove(){}},setAttribute(){},showModal(){},close(){}});}
const document={getElementById:el,querySelector:()=>el('upload'),querySelectorAll:()=>[],createElement:()=>canvas(),addEventListener(name,fn){(events[name]??=[]).push(fn);},dispatchEvent(e){for(const f of events[e.type]||[])f(e);},hidden:false};
const ctx={document,WallCore:require('../client/core.js'),WallPrint:require('../client/print.js'),localStorage:{getItem(){return null},setItem(){}},requestAnimationFrame:()=>0,cancelAnimationFrame(){},setInterval(){},setTimeout,Blob,File,FormData,Image,Event,CustomEvent,TextEncoder,URL,crypto,console,confirm:()=>false,fetch:async path=>Response.json(path==='/api/jobs'?{jobs:[]}:{magnific:false,adobe:false,encrypted:true})};vm.createContext(ctx);
vm.runInContext(fs.readFileSync('client/app.js','utf8'),ctx);vm.runInContext(fs.readFileSync('client/studio.js','utf8'),ctx);
assert.equal(vm.runInContext('current.p.total',ctx),400);assert.equal(Number(nodes.height.value),2.4);assert.equal(nodes.wallUnit.value,'m');
vm.runInContext("switchUnit('m')",ctx);assert.equal(Number(nodes.width.value),4);assert.equal(vm.runInContext('current.p.total',ctx),400);
vm.runInContext("switchUnit('mm')",ctx);assert.equal(Number(nodes.width.value),4000);assert.equal(vm.runInContext('current.p.total',ctx),400);
vm.runInContext("switchUnit('cm')",ctx);

const original=createCanvas(800,480),o=original.getContext('2d');o.fillStyle='#d82d24';o.fillRect(0,0,800,480);o.fillStyle='#e0ac22';o.fillRect(80,80,240,190);const bytes=original.toBuffer('image/png'),im=new Image();im.src=bytes;Object.defineProperties(im,{naturalWidth:{value:800},naturalHeight:{value:480}});ctx.testImage=im;ctx.testFile=new File([bytes],'source.png',{type:'image/png'});
vm.runInContext("image=testImage;studioState.currentFile=testFile;studioState.region={x:100,y:100,w:200,h:150};$('feather').value=0;studioState.sourceHash='a'.repeat(64)",ctx);
async function decode(blob){const b=await blob.arrayBuffer(),i=new Image();await new Promise((resolve,reject)=>{i.onload=resolve;i.onerror=reject;i.src=Buffer.from(b);});const c=createCanvas(i.width,i.height);c.getContext('2d').drawImage(i,0,0);return c;}
(async()=>{
 const input=await vm.runInContext("inputForAI('adobe')",ctx),f=input.placement.apiFrame,s=await decode(input.source),mask=await decode(input.mask),m=mask.getContext('2d');
 assert.equal(s.width,f.width);assert.equal(s.height,f.height);assert.equal(mask.width,s.width);assert.equal(mask.height,s.height);assert(Math.abs((f.w/f.h)/(input.placement.w/input.placement.h)-1)<.001);
 const sx=f.x+20/240*f.w,sy=f.y+20/190*f.h,sw=200/240*f.w,sh=150/190*f.h;
 assert.equal(m.getImageData(Math.round(sx+sw/2),Math.round(sy+sh/2),1,1).data[0],255,'White means selected/editable');assert.equal(m.getImageData(0,0,1,1).data[0],0,'Context and frame padding stay protected');
 const rc=s.getContext('2d');rc.fillStyle='#2563eb';rc.fillRect(sx,sy,sw,sh);rc.fillStyle='#16a34a';rc.fillRect(sx+sw/2,sy,sw/2,sh);
 const result=new Image();await new Promise((resolve,reject)=>{result.onload=resolve;result.onerror=reject;result.src=s.toBuffer('image/png');});Object.defineProperties(result,{naturalWidth:{value:s.width},naturalHeight:{value:s.height}});ctx.result=result;ctx.place=input.placement;ctx.applied=null;vm.runInContext("loadImage=file=>{applied=file};studioState.candidate={blob:new Blob([]),im:result,job:{id:'adobe-test-result',provider:'adobe',kind:'enhance',sourceHash:studioState.sourceHash,placement:place}}",ctx);
 await vm.runInContext("$('applyAI').onclick()",ctx);assert(ctx.applied,'Edited image must apply');const actual=await decode(ctx.applied),pix=actual.getContext('2d'),got=pix.getImageData(0,0,800,480).data,want=o.getImageData(0,0,800,480).data;
 for(let y=0;y<480;y++)for(let x=0;x<800;x++)if(x<100||x>=300||y<100||y>=250){const k=(y*800+x)*4;for(let j=0;j<4;j++)assert.equal(got[k+j],want[k+j],'Pixels outside selected ROI must not change');}
 assert.deepEqual([...pix.getImageData(150,170,1,1).data],[37,99,235,255]);assert.deepEqual([...pix.getImageData(250,170,1,1).data],[22,163,74,255]);
 assert.throws(()=>ctx.aiResultRect(input.placement,input.placement.selection,2048,2048),/tỷ lệ/);
 for(const [w,h] of [[4000,2000],[20,2000],[2000,20],[512,512]]){const frame=ctx.adobeWorkingFrame(w,h);assert(frame.x>=0&&frame.y>=0&&frame.x+frame.w<=frame.width&&frame.y+frame.h<=frame.height);}
 console.log('PASS: supported Adobe working canvas, source/mask alignment and polarity, aspect-preserving unpadding, selected colors map correctly, every outside-ROI pixel unchanged; wrong result aspect blocked');
})();
