import {build} from 'esbuild';
import {copyFile,mkdir} from 'node:fs/promises';
await mkdir('../../client/vendor',{recursive:true});
await build({entryPoints:['entry.mjs'],bundle:true,format:'esm',minify:true,target:'es2022',outfile:'../../client/vendor/three-bundle.js',legalComments:'eof'});
await copyFile('node_modules/three/LICENSE','../../client/vendor/THREE-LICENSE.txt');
