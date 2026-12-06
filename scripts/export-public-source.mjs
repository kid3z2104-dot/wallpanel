// Public GitHub mirror: source only, no private source history or personal reference media.
import {execFileSync} from 'node:child_process';
import {readFile,writeFile,mkdir,copyFile,stat} from 'node:fs/promises';
import {resolve,dirname,join} from 'node:path';
import {createCanvas} from '@napi-rs/canvas';
const index=process.argv.indexOf('--out'),out=resolve(process.argv[index+1]||'');
if(index<0||out===process.cwd()||!out.startsWith('/workspace/output/'))throw Error('Use --out /workspace/output/<new-directory>.');
try{await stat(out);throw Error('Output already exists; use a new directory.');}catch(e){if(e.code!=='ENOENT')throw e;}
const names=[...new Set(execFileSync('git',['ls-files','--cached','--others','--exclude-standard','-z'],{encoding:'utf8'}).split('\0').filter(Boolean))];
const omitted=[];
for(const name of names){if(name.startsWith('dist/')||name.startsWith('.reports/')||name.startsWith('.sites-runtime/')||name.startsWith('.git/')||/(^|\/)\.env(?:\.|$)/.test(name))continue;
 const target=join(out,name);await mkdir(dirname(target),{recursive:true});
 const personal=/^modules\/(?:camera\/media\/|frame\/assets\/|wall\/media\/mc\.png)/.test(name)&&/\.(?:png|jpe?g|webp)$/i.test(name);
 if(personal){const canvas=createCanvas(480,270),x=canvas.getContext('2d');x.fillStyle='#1d2026';x.fillRect(0,0,480,270);x.fillStyle='#eceae5';x.font='19px Arial';x.fillText('PRIVATE ASSET OMITTED',25,120);x.font='15px Arial';x.fillText('Import your own image in the app.',25,150);await writeFile(target,canvas.toBuffer(name.endsWith('.png')?'image/png':'image/jpeg'));omitted.push(name);}
 else await copyFile(name,target);
}
await writeFile(join(out,'PUBLIC_SOURCE.md'),'# Public source mirror\n\nApplication source mirrors the Sites implementation. Private Git history and built Worker archives are excluded. The following personal/reference media are replaced with visibly labelled omission cards; these cards are not design deliverables and do not reproduce the live Site media. Import your own licensed images. Runtime API credentials are never included.\n\n'+omitted.map(n=>'- '+n).join('\n')+'\n');
const ignore=await readFile(join(out,'.gitignore'),'utf8');await writeFile(join(out,'.gitignore'),ignore+'\n# Rebuild deployment artifacts locally.\ndist/\n');
console.log(JSON.stringify({directory:out,privateMediaReplaced:omitted.length,sourceOnly:true}));
