import {readdir,rm} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
const root=fileURLToPath(new URL('../',import.meta.url)),removed=[];
async function walk(directory){for(const item of await readdir(directory,{withFileTypes:true})){if(item.isSymbolicLink()||['.git','node_modules','.impeccable','.venv'].includes(item.name)||item.name.startsWith('.venv-'))continue;const path=join(directory,item.name);if(item.isDirectory()){if(item.name==='__pycache__'){await rm(path,{recursive:true});removed.push(path.slice(root.length));}else await walk(path);}else if(['.DS_Store','Thumbs.db'].includes(item.name)){await rm(path);removed.push(path.slice(root.length));}}}
await walk(root);console.log(JSON.stringify({removed,sourceFilesRemoved:0,note:'Generated Python bytecode and OS metadata only; sources, assets, profiles, exports, skills and dependencies retained.'}));
