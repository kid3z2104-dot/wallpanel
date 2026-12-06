(function(root){'use strict';
// Photoshop PSD v1, RGB 8-bit, real named RGBA layers and an opaque merged preview.
// RLE rows are encoded separately to keep temporary working memory bounded.
const MAX_PIXELS=20e6,enc=new TextEncoder();
function u16(n){const b=new Uint8Array(2);new DataView(b.buffer).setUint16(0,n);return b;}
function u32(n){const b=new Uint8Array(4);new DataView(b.buffer).setUint32(0,n);return b;}
function i16(n){const b=new Uint8Array(2);new DataView(b.buffer).setInt16(0,n);return b;}
function cat(...parts){const out=new Uint8Array(parts.reduce((n,p)=>n+p.length,0));let at=0;for(const p of parts){out.set(p,at);at+=p.length;}return out;}
function pascal(name,multiple){const s=enc.encode(name).slice(0,255),n=Math.ceil((1+s.length)/multiple)*multiple,b=new Uint8Array(n);b[0]=s.length;b.set(s,1);return b;}
function unicode(name){const b=new Uint8Array(4+name.length*2),v=new DataView(b.buffer);v.setUint32(0,name.length);for(let i=0;i<name.length;i++)v.setUint16(4+i*2,name.charCodeAt(i));return b;}
function resource(id,data){return cat(enc.encode('8BIM'),u16(id),pascal('',2),u32(data.length),data,...(data.length%2?[new Uint8Array(1)]:[]));}
function packbits(row){const out=new Uint8Array(row.length+Math.ceil(row.length/128)+2);let i=0,j=0;while(i<row.length){let run=1;while(run<128&&i+run<row.length&&row[i+run]===row[i])run++;if(run>=3){out[j++]=257-run;out[j++]=row[i];i+=run;continue;}const start=i;i+=run;while(i<row.length&&i-start<128){run=1;while(run<3&&i+run<row.length&&row[i+run]===row[i])run++;if(run>=3)break;i+=Math.min(run,128-(i-start));}out[j++]=i-start-1;out.set(row.subarray(start,i),j);j+=i-start;}return out.slice(0,j);}
async function channels(canvas,count){const ctx=canvas.getContext('2d'),rows=Array.from({length:count},()=>[]),lengths=Array.from({length:count},()=>new Uint8Array(canvas.height*2)),views=lengths.map(b=>new DataView(b.buffer)),line=new Uint8Array(canvas.width);for(let y=0;y<canvas.height;y++){
 const rgba=ctx.getImageData(0,y,canvas.width,1).data;
 for(let c=0;c<count;c++){for(let x=0;x<canvas.width;x++)line[x]=rgba[x*4+c];const packed=packbits(line);if(packed.length>65535)throw Error('Dòng PSD vượt giới hạn RLE.');views[c].setUint16(y*2,packed.length);rows[c].push(packed);}
 if(y%128===0)await new Promise(r=>setTimeout(r,0));
 }return rows.map((parts,c)=>new Blob([u16(1),lengths[c],...parts]));}
function validate(width,height,layers){if(!Number.isInteger(width)||!Number.isInteger(height)||width<1||height<1||Math.max(width,height)>16000||width*height>MAX_PIXELS)throw Error('PSD giới hạn 20 megapixel/dải. Giảm rộng dải; vẫn giữ nguyên chiều cao.');if(!Array.isArray(layers)||!layers.length||layers.length>16)throw Error('PSD cần 1–16 layer.');}
async function write({width,height,ppiX,ppiY=ppiX,icc,composite,layers,onProgress=()=>{}}){validate(width,height,layers);if(!(ppiX>0&&ppiY>0&&ppiX<32768&&ppiY<32768))throw Error('PPI PSD không hợp lệ.');if(composite.width!==width||composite.height!==height)throw Error('Preview PSD sai kích thước.');if(!ArrayBuffer.isView(icc)||icc.BYTES_PER_ELEMENT!==1||icc.length<128)throw Error('PSD cần ICC sRGB.');
 const resolution=cat(u32(Math.round(ppiX*65536)),u16(1),u16(1),u32(Math.round(ppiY*65536)),u16(1),u16(1));
 const resources=cat(resource(1005,resolution),resource(1039,icc)),records=[],pixels=[];
 // Records and pixels use Photoshop top-to-bottom order. Each rendered canvas is released.
 for(const [index,layer] of layers.entries()){onProgress(index,layers.length,layer.name);const c=await layer.render();if(c.width!==width||c.height!==height){c.width=1;throw Error('Layer PSD sai kích thước.');}let data;try{data=await channels(c,4);}finally{c.width=1;c.height=1;}
 const rawName=unicode(layer.name),uni=cat(rawName,new Uint8Array((4-rawName.length%4)%4)),extra=cat(u32(0),u32(0),pascal(layer.name.replace(/[^\x20-\x7e]/g,'_'),4),enc.encode('8BIMluni'),u32(uni.length),uni,...(uni.length%2?[new Uint8Array(1)]:[]));
 records.push(cat(u32(0),u32(0),u32(height),u32(width),u16(4),...data.map((b,c)=>cat(i16(c===3?-1:c),u32(b.size))),enc.encode('8BIMnorm'),new Uint8Array([255,0,0,0]),u32(extra.length),extra));pixels.push(...data);
 }
 const info=new Blob([i16(layers.length),...records,...pixels]),even=info.size%2?new Uint8Array(1):new Uint8Array(0),layerMask=new Blob([u32(info.size+even.length),info,even,u32(0)]);
 onProgress(layers.length,layers.length,'Preview');const merged=await channels(composite,3),tables=[],data=[];for(const b of merged){tables.push(b.slice(2,2+height*2));data.push(b.slice(2+height*2));}
 const header=cat(enc.encode('8BPS'),u16(1),new Uint8Array(6),u16(3),u32(height),u32(width),u16(8),u16(3));
 return new Blob([header,u32(0),u32(resources.length),resources,u32(layerMask.size),layerMask,u16(1),...tables,...data],{type:'image/vnd.adobe.photoshop'});
}
function fitStrips(settings,planner){const p=planner(settings);if(p.panels.every(v=>v.pxW*v.pxH<=MAX_PIXELS))return{roll:settings.roll,plan:p,changed:false};
 const h=Math.max(...p.panels.map(v=>v.pxH)),dx=p.widthPx/p.total,roll=Math.min(settings.roll,Math.floor(Math.floor(MAX_PIXELS/h)/dx*100)/100);
 if(!(roll>0))throw Error('Không đủ bộ nhớ cho dải đứng ở PPI này. Giảm PPI.');
 const candidate=planner({...settings,roll});if(candidate.panels.some(v=>v.pxW*v.pxH>MAX_PIXELS))throw Error('Không thể chia PSD ở PPI này. Giảm PPI; không chia ngang.');
 return{roll,plan:candidate,changed:roll!==settings.roll};
}
const api={MAX_PIXELS,write,fitStrips};if(typeof module!=='undefined')module.exports=api;else root.WallPSD=api;
})(typeof window!=='undefined'?window:globalThis);
