// Deterministic ZIP STORE for the small, allowlisted worker download. No Python/runtime dependency.
export function crc32(bytes){let crc=0xffffffff;for(const byte of bytes){crc^=byte;for(let bit=0;bit<8;bit++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}return(crc^0xffffffff)>>>0;}
export function zipStore(entries){
 const local=[],central=[];let offset=0;const names=new Set();
 for(const {name,bytes} of [...entries].sort((a,b)=>a.name.localeCompare(b.name,'en'))){
  if(typeof name!=='string'||!name||name.startsWith('/')||/[:\u0000-\u001f\\]/.test(name)||name.split('/').some(v=>!v||v==='.'||v==='..')||names.has(name))throw Error('Unsafe or duplicate ZIP path.');names.add(name);
  const path=Buffer.from(name,'utf8'),data=Buffer.from(bytes);if(path.length>65535||data.length>0xffffffff)throw Error('ZIP entry exceeds classic ZIP limits.');const crc=crc32(data),header=Buffer.alloc(30+path.length);
  header.writeUInt32LE(0x04034b50,0);header.writeUInt16LE(20,4);header.writeUInt16LE(0x800,6);header.writeUInt16LE(0x2821,12);header.writeUInt32LE(crc,14);header.writeUInt32LE(data.length,18);header.writeUInt32LE(data.length,22);header.writeUInt16LE(path.length,26);path.copy(header,30);local.push(header,data);
  const record=Buffer.alloc(46+path.length);record.writeUInt32LE(0x02014b50,0);record.writeUInt16LE(20,4);record.writeUInt16LE(20,6);record.writeUInt16LE(0x800,8);record.writeUInt16LE(0x2821,14);record.writeUInt32LE(crc,16);record.writeUInt32LE(data.length,20);record.writeUInt32LE(data.length,24);record.writeUInt16LE(path.length,28);record.writeUInt32LE(offset,42);path.copy(record,46);central.push(record);offset+=header.length+data.length;
 }
 if(entries.length>65535||offset>0xffffffff)throw Error('Archive exceeds classic ZIP limits.');const size=central.reduce((n,v)=>n+v.length,0),end=Buffer.alloc(22);end.writeUInt32LE(0x06054b50);end.writeUInt16LE(entries.length,8);end.writeUInt16LE(entries.length,10);end.writeUInt32LE(size,12);end.writeUInt32LE(offset,16);return Buffer.concat([...local,...central,end]);
}
