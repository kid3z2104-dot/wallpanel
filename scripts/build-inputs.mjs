import {readFile} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
import {resolve,sep} from 'node:path';
import {zipStore} from './archive.mjs';
export const PRINT_WORKER_FILES=Object.freeze(['Dockerfile','README.md','requirements.txt','server.py']);
export async function printWorkerZip(directory){const base=directory instanceof URL?directory:pathToFileURL(resolve(directory)+sep);return zipStore(await Promise.all(PRINT_WORKER_FILES.map(async name=>({name,bytes:await readFile(new URL(name,base))}))));}
