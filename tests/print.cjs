const testPath=require('./test-path.cjs');
const fs=require('node:fs'),assert=require('node:assert/strict');
const P=require('../client/print.js');
function canvas(w,h){return{width:w,height:h,getContext(){return{getImageData(x,y,width,rows){const data=new Uint8ClampedArray(width*rows*4);for(let yy=0;yy<rows;yy++)for(let xx=0;xx<width;xx++){const i=(yy*width+xx)*4;data[i]=xx%256;data[i+1]=(y+yy)%256;data[i+2]=127;data[i+3]=255;}return{data};}};}};}
(async()=>{const c=canvas(128,96),options={id:'M-01-01',widthCm:32,heightCm:24,ppi:100,scale:1,panel:{margin:.5,bleed:.3,band:4,coreW:28,coreH:18}};
for(const [name,blob] of [['print-test.tif',await P.tiff(c,options)],['print-test.pdf',await P.pdf(c,options)],['print-test-scale10.pdf',await P.pdf(c,{...options,scale:10})]])fs.writeFileSync(testPath(name),Buffer.from(await blob.arrayBuffer()));
// Single-strip TIFF exercises inline offsets/counts.
fs.writeFileSync(testPath('print-one-strip.tif'),Buffer.from(await(await P.tiff(canvas(8,8),{widthCm:2,heightCm:2})).arrayBuffer()));
await assert.rejects(()=>P.pdf(c,{...options,widthCm:600,heightCm:600}),/200 inch/);
console.log('PASS: TIFF multi/single strips; lossless PDF at 1:1 and 1:10 generated');})();
