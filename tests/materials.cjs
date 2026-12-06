const testPath=require('./test-path.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),crypto=require('node:crypto');
const {createCanvas}=require('@napi-rs/canvas'),M=require('../client/materials.js'),D=require('../client/design-core.js');M.setCanvasFactory(createCanvas);D.setSurfaceEngine(M);
const sha=data=>crypto.createHash('sha256').update(data).digest('hex');
const hashes=new Set();for(const material of M.catalog){const a=M.tile(material.id,128),b=M.tile(material.id,128);assert.equal(a,b);const data=a.getContext('2d').getImageData(0,0,128,128).data;const values=Array.from({length:128*128},(_,i)=>data[i*4]);assert(Math.max(...values)-Math.min(...values)>15);hashes.add(sha(Buffer.from(data)));}assert.equal(hashes.size,6);
// Grain orientation must be present in the generated brushed surface.
const brush=M.tile('brushed',256).getContext('2d').getImageData(0,0,256,256).data;let horizontal=0,vertical=0;for(let y=1;y<256;y++)for(let x=1;x<256;x++){const i=(y*256+x)*4;horizontal+=Math.abs(brush[i]-brush[i-4]);vertical+=Math.abs(brush[i]-brush[i-1024]);}assert(horizontal>vertical*3);
const wall={total:160,height:100},make=s=>D.calculate({...D.defaults,logo:false,...s},wall);
function render(m,production){const c=createCanvas(960,600),ctx=c.getContext('2d');ctx.scale(6,6);D.paint(ctx,m,{production});return c.toBuffer('image/png');}
const physical0=make({build:'panel',depth:0}),physical30=make({build:'panel',depth:30});assert.equal(sha(render(physical0,true)),sha(render(physical30,true)),'Physical panel shadows/bevels must not be baked into print art');assert.notEqual(sha(render(physical0,false)),sha(render(physical30,false)),'Concept preview must show the depth difference');
assert.notEqual(sha(render(make({textureStrength:0}),true)),sha(render(make({textureStrength:70}),true)));
assert.throws(()=>make({textureScale:0}),/tỉ lệ/);assert.throws(()=>make({wallMaterial:'unknown'}),/Vật liệu/);
const sheet=createCanvas(1200,1080),ctx=sheet.getContext('2d');ctx.fillStyle='#f5f6ef';ctx.fillRect(0,0,1200,1080);const colors={plaster:'#cbc5ba',travertine:'#b9aa91',oak:'#b18b58',brushed:'#b79863',fabric:'#b8aa9d',paint:'#78887e'};
for(const [i,material] of M.catalog.entries()){const c=createCanvas(550,300),cx=c.getContext('2d'),m=make({panelMaterial:material.id,textureStrength:60,textureScale:100});cx.scale(550/18,300/12);M.fill(cx,m,{kind:'rect',x:0,y:0,w:18,h:12},colors[material.id],{quality:'final'});const x=(i%2)*600+25,y=Math.floor(i/2)*360+20;ctx.drawImage(c,x,y);ctx.fillStyle='#173a32';ctx.font='22px Arial';ctx.fillText(material.name,x+4,y+335);}
fs.writeFileSync(testPath('wallprint-material-swatches.png'),sheet.toBuffer('image/png'));
console.log('PASS: six distinct deterministic textures, brushed anisotropy, texture controls, print/physical-shadow separation and material validation');
