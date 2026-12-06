const testPath=require('./test-path.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
const {createCanvas,Image}=require('@napi-rs/canvas');
const core=require('../client/core.js');
const s={layout:'inside',width:240,height:95,left:10,right:10,roll:80,length:120,overlap:2,bleed:.5,margin:.2,ppi:20,labelSize:3,labelPlace:'none',labelColor:'blend',tile:512,aiOverlap:64,focusX:50,focusY:50};
const nodes={};const el=id=>nodes[id]??={value:s[id]??({exportFormat:'pdf',pdfScale:'1',colorMode:'srgb'}[id]??''),checked:true,hidden:false,disabled:false,addEventListener(){},classList:{add(){},remove(){}},getContext(){}};
const doc={getElementById:el,querySelector:()=>el('upload'),querySelectorAll:()=>[],dispatchEvent(){},createElement(type){assert.equal(type,'canvas');const c=createCanvas(1,1);c.toBlob=(cb)=>cb(new Blob([c.toBuffer('image/png')],{type:'image/png'}));return c;}};
const sandbox={WallCore:core,WallPrint:require('../client/print.js'),document:doc,localStorage:{getItem(){return null},setItem(){}},requestAnimationFrame:()=>0,cancelAnimationFrame(){},Blob,TextEncoder,URL,console,setTimeout,Event,Image};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync('client/app.js','utf8'),sandbox);
const source=createCanvas(768,512),ctx=source.getContext('2d'),pixels=ctx.createImageData(768,512);for(let y=0;y<512;y++)for(let x=0;x<768;x++){const i=(y*768+x)*4;pixels.data[i]=x%256;pixels.data[i+1]=y%256;pixels.data[i+2]=(x+y)%256;pixels.data[i+3]=255;}ctx.putImageData(pixels,0,0);const image=new Image();image.src=source.toBuffer('image/png');Object.defineProperties(image,{naturalWidth:{value:768},naturalHeight:{value:512}});sandbox.sourceImage=image;
vm.runInContext('image=sourceImage;update();',sandbox);
(async()=>{await image.decode();const p=vm.runInContext('current.p',sandbox),canvases=await vm.runInContext('Promise.all(current.p.panels.map(v=>renderPanel(v)))',sandbox);
 assert(p.panels.every(v=>v.row===1&&v.pxY===0&&v.pxCoreY1===p.heightPx&&v.overlapBottom===0));let pairs=0;const ids=new Map(p.panels.map((v,i)=>[v.id,i]));
 for(const seam of p.seams){const i=ids.get(seam.from),j=ids.get(seam.to),a=p.panels[i],b=p.panels[j],g=seam.global;if(!g.w||!g.h)continue;const ca=canvases[i],cb=canvases[j],pa=ca.getContext('2d').getImageData(seam.fromFile.x,seam.fromFile.y,g.w,g.h).data,pb=cb.getContext('2d').getImageData(seam.toFile.x,seam.toFile.y,g.w,g.h).data;assert.equal(Buffer.compare(Buffer.from(pa),Buffer.from(pb)),0,'Every shared pixel must match: '+seam.id);pairs++;}
 const assembled=createCanvas(p.widthPx,p.heightPx),ac=assembled.getContext('2d');for(const [i,v] of p.panels.entries())ac.drawImage(canvases[i],v.trimOffsetPx.x,v.trimOffsetPx.y,v.pxCoreW,v.pxCoreH,v.pxX,v.pxY,v.pxCoreW,v.pxCoreH);
 const ref=createCanvas(p.widthPx,p.heightPx),rc=ref.getContext('2d'),crop=core.crop(768,512,p.total/p.height,50,50);rc.imageSmoothingEnabled=true;rc.imageSmoothingQuality='high';rc.drawImage(image,crop.x,crop.y,crop.w,crop.h,0,0,p.widthPx,p.heightPx);
 const ar=ac.getImageData(0,0,p.widthPx,p.heightPx).data,rr=rc.getImageData(0,0,p.widthPx,p.heightPx).data;let differences=0,maxDifference=0;for(let k=0;k<ar.length;k++)if(ar[k]!==rr[k]){differences++;maxDifference=Math.max(maxDifference,Math.abs(ar[k]-rr[k]));}assert(maxDifference<=1,'Global reference raster differs by more than one quantization level: '+maxDifference);assert(differences<ar.length*.001,'Unexpectedly large difference from independently rasterized reference');

assert(pairs>0);const v=p.panels[0],c=canvases[0];assert.equal(c.width,v.pxW);assert.equal(c.height,v.pxH);const marginPixel=c.getContext('2d').getImageData(0,0,1,1).data;assert.deepEqual([...marginPixel],[255,255,255,255]);
const pdf=await vm.runInContext("panelBlob(current.p.panels[0],'pdf')",sandbox);fs.writeFileSync(testPath('render-panel.pdf'),Buffer.from(await pdf.arrayBuffer()));
console.log('PASS: real raster rendering, '+pairs+' shared overlaps match pixel-for-pixel, bleed/margins, full PDF panel pipeline');})();
