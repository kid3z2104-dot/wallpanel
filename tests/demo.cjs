const assert=require('node:assert/strict'),D=require('../client/demo-core.js');
const unit=[[0,0],[1,0],[1,1],[0,1]];
assert.equal(D.restore().height,200);assert.throws(()=>D.restore({height:201}),/200/);assert.throws(()=>D.restore({width:NaN}),/Ngang/);assert.equal(D.restore({wipe:0}).wipe,0);
assert.throws(()=>D.homography([[0,0],[1,1],[1,0],[0,1]]),/chéo/);assert.throws(()=>D.homography([[0,0],[0,1],[1,1],[1,0]]),/đảo/);assert.throws(()=>D.homography([[0,0],[0,0],[1,1],[0,1]]));
for(let i=0;i<120;i++){const a=i/120,q=[[.05+a*.1,.08],[.9,.02+a*.08],[.8+a*.1,.95],[.02,.8+a*.1]],h=D.homography(q),inverse=D.inverse(h);for(let j=0;j<4;j++){const p=D.map(h,...unit[j]);assert(Math.abs(p.x-q[j][0])<1e-9);assert(Math.abs(p.y-q[j][1])<1e-9);}for(let y=0;y<=1;y+=.1)for(let x=0;x<=1;x+=.1){const p=D.map(h,x,y),back=D.map(inverse,p.x,p.y);assert(Math.abs(back.x-x)<1e-9&&Math.abs(back.y-y)<1e-9);}}
const W=32,H=24,photo={width:W,height:H,data:new Uint8ClampedArray(W*H*4)},art={width:W,height:H,data:new Uint8ClampedArray(W*H*4)},mask={width:W,height:H,data:new Uint8ClampedArray(W*H*4)};
for(let i=0;i<W*H;i++){photo.data.set([i%255,70,90,255],i*4);art.data.set([250,i%200,15,255],i*4);mask.data.set(i%W<16?[255,255,255,255]:[0,0,0,255],i*4);}
assert.deepEqual(D.composite(photo,art,unit).data,art.data,'Identity mapping samples every source pixel at its center');assert.deepEqual(D.composite(photo,art,unit,{wipe:0}).data,photo.data);
const kept=D.composite(photo,art,unit,{mask}).data;for(let i=0;i<W*H;i++)assert.deepEqual(kept.slice(i*4,i*4+4),(i%W<16?photo:art).data.slice(i*4,i*4+4));
const quad=[[.2,.2],[.8,.1],[.7,.9],[.1,.8]],perspective=D.composite(photo,art,quad);assert.deepEqual(perspective.data.slice(0,4),photo.data.slice(0,4));assert.notDeepEqual(perspective.data,photo.data);
mask.data.fill(255);photo.data[3]=0;assert.deepEqual(D.composite(photo,art,unit,{mask}).data,photo.data,'Protected foreground pixels including alpha remain exact');assert.throws(()=>D.composite(photo,art,unit,{mask:{...mask,width:30}}),/Mask/);
const fit=D.fit(100,100,200,100,'contain');assert.deepEqual([fit.x,fit.y,fit.w,fit.h],[50,0,100,100]);const crop=D.fit(100,100,200,100,'cover');assert.equal(crop.y,-50);assert.equal(crop.cropped,true);
console.log('PASS: project/2m validation, 120 projective transforms and inverses, exact identity pixels, mask/alpha preservation, exterior pixels unchanged, comparison wipe and explicit fit/crop');
