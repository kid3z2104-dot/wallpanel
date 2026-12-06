const testPath=require('./test-path.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs');
const {createCanvas}=require('@napi-rs/canvas');
const M=require('../client/materials.js');M.setCanvasFactory(createCanvas);
const D=require('../client/design-core.js');D.setSurfaceEngine(M);const P=require('../client/core.js');
const wall={total:400,height:240,regions:[{code:'L',x:0,w:40},{code:'M',x:40,w:320},{code:'R',x:360,w:40}],wrap:false};
const m=D.calculate(D.defaults,wall);assert(Math.abs(m.view.w-2*200*Math.tan(14*Math.PI/180))<1e-10);assert(m.frameCoverage>.99);assert(m.head.y>=m.view.y&&m.head.y+m.head.h<=m.view.y+m.view.h);
const close=D.calculate({...D.defaults,standoff:120},wall);assert(close.head.w>m.head.w);
const wide=D.calculate({...D.defaults,aspect:'16:9'},wall);assert.equal(wide.view.w,m.view.w);assert(wide.view.h<m.view.h);
assert.throws(()=>D.calculate({...D.defaults,standoff:200},wall),/nhỏ hơn/);
assert.throws(()=>D.calculate({...D.defaults,hfov:0},wall),/HFOV/);
const wrapped=D.calculate({...D.defaults,aspect:'16:9',hfov:100},{...wall,wrap:true});assert.equal(wrapped.front.w,320);assert(wrapped.frameCoverage<1);
const optimize=D.optimize({...D.defaults,brandX:0,brandY:90},wall),optimized=D.calculate(optimize,wall);assert(D.intersect(optimized.logo,optimized.safe)>m.logo.w*m.logo.h*.98);assert.equal(D.intersect(optimized.logo,optimized.head),0);
const risky=D.calculate({...D.defaults,preset:'oak',pitch:1,finish:'gloss'},wall);assert(D.critique(risky).some(n=>n.title==='Nhịp nan trong video'&&n.level==='warn'));assert(D.critique(risky).some(n=>n.title==='Phản xạ vật liệu'&&n.level==='warn'));
const sheet=createCanvas(1600,1200),ctx=sheet.getContext('2d');ctx.fillStyle='#f7f9f3';ctx.fillRect(0,0,1600,1200);
for(const [i,preset] of D.presets.entries()){
 const model=D.calculate({...D.defaults,preset:preset.id,base:preset.base,accent:preset.accent},wall),c=createCanvas(760,456),cctx=c.getContext('2d');cctx.scale(c.width/model.W,c.height/model.H);D.paint(cctx,model);const x=(i%2)*800+20,y=Math.floor(i/2)*300+20;ctx.drawImage(c,x,y,760,240);ctx.fillStyle='#173a32';ctx.font='18px Arial';ctx.fillText(preset.name,x+8,y+266);
 const center=c.getContext('2d').getImageData(380,220,1,1).data;assert.equal(center[3],255);assert(model.shapes.length>0);
 for(const shape of model.shapes)assert(Number.isFinite(shape.x)&&Number.isFinite(shape.w));
}
fs.writeFileSync(testPath('wallprint-design-contact.png'),sheet.toBuffer('image/png'));
console.log('PASS: FOV and subject projection, safe-logo optimization, wrap front-plane limits, honest moire/gloss warnings, eight original artwork renders');
