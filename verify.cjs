const testPath=require('./tests/test-path.cjs');
const assert=require('node:assert/strict');
const {plan,crop,aiPlan}=require('./client/core.js');
const base={layout:'inside',width:400,height:200,left:40,right:40,roll:110,length:300,overlap:2,ppi:100,labelSize:3,labelPlace:'band',tile:512,aiOverlap:64,focusX:50,focusY:50};
function verify(s){const p=plan(s);let area=0;for(const v of p.panels){assert.equal(v.row,1);assert.equal(v.pxY,0);assert.equal(v.pxCoreY1,p.heightPx);assert.equal(v.overlapBottom,0);assert(v.printW<=s.roll+1e-7);assert(v.printH<=s.length+1e-7);assert(v.pxW>0&&v.pxH>0);assert(v.pxImageX1<=p.widthPx);assert(v.y+v.imageH<=p.height+1e-7);area+=v.coreW*v.coreH;
 const right=p.panels.find(q=>Math.abs(q.x-v.x-v.coreW)<1e-7&&q.row===v.row);
 if(right){const start=Math.round(right.x/2.54*s.ppi);assert.equal(start,right.pxX);assert(v.pxX+v.pxW>=right.pxX);}
 }assert(Math.abs(area-p.total*p.height)<1e-5);return p;}
let p=verify(base);assert.equal(p.main,320);assert.equal(p.widthPx,15748);assert.equal(p.heightPx,7874);assert.equal(p.panels.length,5);
assert.equal(verify({...base,layout:'wrap'}).total,480);
assert.equal(verify({...base,left:0,right:0,overlap:0}).panels.length,4);
assert.throws(()=>plan({...base,left:200,right:200}));assert.throws(()=>plan({...base,overlap:110}));assert.throws(()=>plan({...base,aiOverlap:512}));
for(let i=0;i<200;i++)verify({...base,width:100+i*7,height:80+(i%40)*3,left:i%50,right:i%31,roll:40+i%100,length:350,layout:i%2?'wrap':'inside'});
for(const ppi of [75,100,150])verify({...base,ppi,bleed:.3,margin:1});
assert.throws(()=>plan({...base,ppi:200}),/không cắt thành hàng ngang/);
assert.throws(()=>plan({...base,length:200}),/không chia ngang/);
const c=crop(4000,3000,5/3,50,50);assert.equal(c.w,4000);assert.equal(c.h,2400);assert.equal(c.y,300);
const a=aiPlan(4000,2400,p,base);assert.equal(a.suggestedScale,4);assert.equal(a.totalTiles,45);
// Exercise binary exports without browser dependencies.
const fs=require('node:fs'),vm=require('node:vm');const elements={};function el(k){return elements[k]??=( {value:base[k]??({labelColor:'blend',showGrid:true}[k]??''),checked:true,hidden:false,disabled:false,addEventListener(){},getContext(){},classList:{add(){},remove(){}}});}
const sandbox={WallCore:require('./client/core.js'),document:{getElementById:el,dispatchEvent(){},querySelector:()=>el('upload'),querySelectorAll:()=>[]},localStorage:{getItem(){return null},setItem(){}},requestAnimationFrame:()=>0,cancelAnimationFrame(){},Blob,TextEncoder,URL,console,setTimeout,Event,Image:class{}};
vm.createContext(sandbox);vm.runInContext(fs.readFileSync('./client/app.js','utf8'),sandbox);
(async()=>{const zip=await vm.runInContext('zipStore([{name:"test.txt",blob:new Blob(["wallprint"])}])',sandbox);fs.writeFileSync(testPath('wallprint-test.zip'),Buffer.from(await zip.arrayBuffer()));
 const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWQAAAABJRU5ErkJggg==','base64');sandbox.testPng=new Uint8Array(png);const out=vm.runInContext('pngPpi(testPng,100)',sandbox);fs.writeFileSync(testPath('wallprint-test.png'),Buffer.from(await out.arrayBuffer()));console.log('PASS: 203 layouts, crop/upscale plan, ZIP export, PNG PPI metadata');})();
