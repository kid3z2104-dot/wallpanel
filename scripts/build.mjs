import {readFile,mkdir,writeFile,rm,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {printWorkerZip} from './build-inputs.mjs';
const root=new URL('../',import.meta.url);const files=['demo.html','demo-core.js','demo.js','demo.css','index.html','style.css','core.js','app.js','print.js','studio.js','design-core.js','design-ui.js','design.css','materials.js','workflow.js','workbench.css','psd.js','layers-ui.js','production-core.js','production-ui.js','lobby-core.js','lobby-ui.js','signature-core.js','signature-render.js','signature-ui.js','signature.css','signature-3d.js','pipeline-core.js','pipeline-ui.js','pipeline-worker.js','pipeline.css','vendor/three-bundle.js','vendor/THREE-LICENSE.txt'];const assets={};
for(const file of files)assets['/'+file]=await readFile(new URL('client/'+file,root),'utf8');
const zip=await printWorkerZip(new URL('print-worker/',root));
const binary={'/downloads/print-worker.zip':zip.toString('base64')};
assets['/grid-process.py']=await readFile(new URL('native-print/process_grid.py',root),'utf8');
assets['/native-export.py']=await readFile(new URL('native-print/export_native.py',root),'utf8');
assets['/native-requirements.txt']=await readFile(new URL('native-print/requirements.txt',root),'utf8');
assets['/native-readme.txt']=await readFile(new URL('native-print/README.txt',root),'utf8');
assets['/deka-master-prompt.txt']=await readFile(new URL('research/deka-master-prompt.txt',root),'utf8');
binary['/deka-espresso-preview.jpg']={data:(await readFile(new URL('assets/deka-espresso-preview.jpg',root))).toString('base64'),type:'image/jpeg',filename:'deka-espresso-preview.jpg',inline:true};
assets['/design-research.json']=await readFile(new URL('research/design-research.json',root),'utf8');
const modes=[['/','Wall Demo'],['/camera/','Cam A · PTZ'],['/frame/','Lens & bố trí'],['/production/','Công cụ in']];
function addNav(html,active,base=''){
 const nav='<link rel="stylesheet" href="/deka-navigation.css"><nav class="deka-nav" aria-label="DEKA Wall Design"><a class="deka-nav-brand" href="/">DEKA <span>WALL DESIGN</span></a><div>'+modes.map(([url,label])=>'<a href="'+url+'"'+(url===active?' aria-current="page"':'')+'>'+label+'</a>').join('')+'</div></nav>';
 return html.replace(/<head([^>]*)>/i,(m,a)=>'<head'+a+'>'+base).replace(/<body([^>]*)>/i,(m,a)=>'<body'+a+'>'+nav);
}
assets['/deka-navigation.css']=await readFile(new URL('modules/nav.css',root),'utf8');
assets['/index.html']=addNav(assets['/index.html'],'/production/','<base href="/">');
async function moduleAssets(folder,mode,dir=''){
 for(const entry of await readdir(new URL('modules/'+folder+'/'+dir,root),{withFileTypes:true})){
  const rel=dir+entry.name;
  if(entry.isDirectory()){await moduleAssets(folder,mode,rel+'/');continue;}
  const bytes=await readFile(new URL('modules/'+folder+'/'+rel,root));
  const key='/'+folder+'/'+rel;
  const ext=entry.name.split('.').pop();
  const type={jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',svg:'image/svg+xml'}[ext];
  if(type)binary[key]={data:bytes.toString('base64'),type,filename:entry.name,inline:true};
  else assets[key]=rel==='index.html'?addNav(bytes.toString('utf8'),mode,folder==='wall'?'<base href="/wall/">':''):bytes.toString('utf8');
 }
}
await moduleAssets('wall','/');
await moduleAssets('camera','/camera/');
await moduleAssets('frame','/frame/');
const backend=(await readFile(new URL('worker/signature-ai.mjs',root),'utf8'))+'\n'+await readFile(new URL('worker/api.mjs',root),'utf8');
await rm(new URL('dist/',root),{recursive:true,force:true});await mkdir(new URL('dist/server/',root),{recursive:true});await mkdir(new URL('dist/.openai/',root),{recursive:true});
const src='const STATIC_FILES='+JSON.stringify(assets)+';\nconst STATIC_BINARY='+JSON.stringify(binary)+';\n'+backend;
await writeFile(new URL('dist/server/index.js',root),src);
await writeFile(new URL('dist/.openai/hosting.json',root),await readFile(new URL('.openai/hosting.json',root)));
const checksums=Object.fromEntries(Object.keys(assets).sort().map(path=>[path,createHash('sha256').update(assets[path]).digest('hex')]));
await writeFile(new URL('dist/build-manifest.json',root),JSON.stringify({schema:'deka-build-v1',workerSha256:createHash('sha256').update(src).digest('hex'),assets:checksums,printWorkerSha256:createHash('sha256').update(zip).digest('hex')},null,2)+'\n');
console.log('Built Worker and '+files.length+' embedded client assets.');
