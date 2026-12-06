const assert=require('node:assert/strict');
const {plan,aiPlan}=require('../client/core.js');
const base={layout:'inside',width:400,height:240,left:40,right:40,roll:110,length:300,overlap:2,bleed:.3,margin:.2,ppi:100,labelSize:3,labelPlace:'band',tile:512,aiOverlap:64,focusX:50,focusY:50};
let layouts=0,rejected=0;
for(const width of [83.17,127.333,399.99,400,687.21])for(const height of [240,243.317,480.1])for(const ppi of [75,100,150,200])for(const layout of ['inside','wrap']){
 const s={...base,width,height,ppi,layout,left:width*.13,right:width*.17,length:Math.max(300,height+10)};if((height+5)/2.54*ppi>15900){assert.throws(()=>plan(s),/không cắt thành hàng ngang/);rejected++;continue;}const p=plan(s);assert(p.audit.ok);assert.equal(p.audit.coveredPixels,p.widthPx*p.heightPx);
 for(const v of p.panels){assert.equal(v.row,1);assert.equal(v.pxY,0);assert.equal(v.pxCoreY1,p.heightPx);assert.equal(v.overlapBottom,0);assert.equal(v.neighbors.top,null);assert.equal(v.neighbors.bottom,null);assert(v.printW<=s.roll+1e-8);assert(v.printH<=s.length+1e-8);assert(Math.abs(v.pxW/v.printW-p.pixelsPerCmX)<1e-10);assert(Math.abs(v.pxH/v.printH-p.pixelsPerCmY)<1e-10);assert.equal(v.pxCoreX1-v.pxX,v.pxCoreW);assert.equal(v.pxCoreY1-v.pxY,v.pxCoreH);}
 const ids=new Map(p.panels.map(v=>[v.id,v]));for(const seam of p.seams){assert.equal(seam.axis,'x');const a=ids.get(seam.from),b=ids.get(seam.to),g=seam.global;
 assert.equal(seam.fromFile.x+a.renderX-a.marginPxX,g.x);assert.equal(seam.toFile.x+b.renderX-b.marginPxX,g.x);assert.equal(seam.fromFile.y+a.renderY-a.marginPxY,g.y);assert.equal(seam.toFile.y+b.renderY-b.marginPxY,g.y);
 if(seam.axis==='x'){assert.equal(a.pxCoreX1,b.pxX);assert(Math.abs(a.x+a.coreW-b.x)<1e-10);}else{assert.equal(a.pxCoreY1,b.pxY);assert(Math.abs(a.y+a.coreH-b.y)<1e-10);}
 }layouts++;
}
for(const [w,h] of [[100,80],[513,513],[1000,777],[4001,2433],[512,1024]]){
 const p=plan(base),a=aiPlan(w,h,p,base);assert(a.manifestComplete);assert.equal(a.tiles.length,a.totalTiles);
 const input=a.normalizedInput,coverage=new Uint8Array(input.width*input.height);
 for(const tile of a.tiles){const r=tile.input;assert(r.x>=0&&r.y>=0&&r.x+r.w<=input.width&&r.y+r.h<=input.height);assert.equal(r.w+tile.padding.right,base.tile);assert.equal(r.h+tile.padding.bottom,base.tile);assert.equal(tile.upscaled.x,r.x*a.suggestedScale);for(let y=r.y;y<r.y+r.h;y++)for(let x=r.x;x<r.x+r.w;x++)coverage[y*input.width+x]=1;}
 assert(!coverage.includes(0),'AI tile plan must cover every input pixel, including final row/column');
}
assert(rejected>0);console.log('PASS: '+layouts+' full-height vertical layouts, '+rejected+' oversized heights rejected without horizontal cuts; uniform physical pixel pitch, exact shared edges and seam offsets; full AI tile coverage/padding');
