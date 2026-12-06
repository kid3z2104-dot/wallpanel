const {ctx,nodes,events,vm,assert,fs}=require('./studio-harness.cjs')({pipeline:true});
const C=require('../client/core.js');
(async()=>{
const s=vm.runInContext('settings()',ctx);assert.equal(s.height,200);assert.equal(C.plan({...s,height:200}).height,200);for(const height of [200.001,240,250,500])assert.throws(()=>C.plan({...s,height}),/200 cm/);
for(const [unit,max] of [['m',2],['cm',200],['mm',2000]]){vm.runInContext('switchUnit('+JSON.stringify(unit)+')',ctx);assert.equal(Number(nodes.height.max),max);nodes.standardHeight.onclick();assert.equal(vm.runInContext('current.p.height',ctx),200);}
vm.runInContext("switchUnit('cm')",ctx);ctx.alert=message=>{throw Error(message);};const old={app:'Wallprint Studio',version:2,settings:{...s,height:250},workflow:{version:1,state:{version:1,decisions:[{stage:'brief',action:'approve',signature:'old'}]}},signature:vm.runInContext('signatureSnapshot()',ctx),source:{},pipeline:{version:1}};
await nodes.projectFile.onchange({target:{files:[{text:async()=>JSON.stringify(old)}]}});assert.equal(vm.runInContext('current.p.height',ctx),200);assert.equal(vm.runInContext('productionState.decisions.length',ctx),0);assert(nodes.progress.textContent.includes('duyệt in lại'));
const geometry=await import('../modules/frame/geometry.js');assert.equal(geometry.defaults.wallH,2);assert.equal(geometry.limits.wallH[1],2);assert.equal(geometry.parseConfig({...geometry.defaults,wallH:2.5}).wallH,2);
const camera=await import('../modules/camera/geometry.mjs');assert.equal(camera.SET.wall.h,2000);
const three=fs.readFileSync('client/signature-3d.js','utf8');assert(!three.includes('scene.add(floor)'));assert(!fs.readFileSync('modules/camera/app.mjs','utf8').includes('const floor=ctx.createLinearGradient'));assert(!fs.readFileSync('modules/frame/render.js','utf8').includes('poly(c,s,[[-8,0,0]'));assert(!fs.readFileSync('modules/wall/index.html','utf8').includes('class="floor"'));assert(fs.readFileSync('modules/wall/app.js','utf8').includes("mode='wall'"));
console.log('PASS: 2 m default/cap, m/cm/mm limits/reset, legacy project migration and approval reset, frame/camera module heights, no constructed floor across preview renderers');
})().catch(e=>{console.error(e);process.exitCode=1;});
