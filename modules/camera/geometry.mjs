// Source: Phông xanh 4 × 5 m-ho-so.pdf, pages 2, 4, 6, 9.
// PDF convention: x across the room, y from the backdrop wall, h above floor.
export const SET = Object.freeze({
 room:[4000,5000,3200],
 wall:{x:2000,y:120,w:3000,h:2000},
 mc:{x:2000,y:1750,head:1180},
 cam:{x:2000,y:4300,h:1500,yaw:180,tilt:12,focal:32,sensor:23.1},
 table:{x:2000,y:2375,w:2500,d:1250,yaw:0},
 monitor:{x:1450,y:2250,h:719,yaw:180},
 lights:[
  {name:'Key · Dome Mini III',x:1000,y:3000,h:2050,yaw:141,tilt:29,power:75,cct:5600},
  {name:'Fill · LP600R',x:3000,y:3000,h:1800,yaw:-141,tilt:21,power:80,cct:5600},
  {name:'Đèn phông 1 · LP600R',x:1000,y:1000,h:2200,yaw:158,tilt:46,power:65,cct:5600},
  {name:'Đèn phông 2 · LP600R',x:3000,y:1000,h:2200,yaw:-158,tilt:46,power:65,cct:5600}
 ]
});
export const ASPECT=16/9, IMAGE=2000/1250;
export const DEFAULT_CAMERA=Object.freeze({pan:0,tilt:SET.cam.tilt,focal:SET.cam.focal});
export const LIMITS=Object.freeze({mc:{x:[250,3750],y:[450,3300]},table:{x:[1250,2750],y:[745,3475]}});
export function positionFor(kind,x,y){
 const bounds=LIMITS[kind], bound=(v,a)=>Math.max(a[0],Math.min(a[1],Math.round(v/5)*5));
 return {x:bound(x,bounds.x),y:bound(y,bounds.y)};
}
export function cameraProjection({pan,tilt,focal}){
 const P=pan*Math.PI/180,T=tilt*Math.PI/180,c=Math.cos(P),s=Math.sin(P),C=Math.cos(T),S=Math.sin(T);
 const scale=focal/SET.cam.sensor;
 return (x,y,h)=>{
  const dx=x-SET.cam.x,dy=SET.cam.y-y,dh=h-SET.cam.h;
  const forward=dy*c+dx*s,right=dx*c-dy*s,depth=forward*C-dh*S;
  return [.5+right/depth*scale,.5-(forward*S+dh*C)/depth*scale*ASPECT,depth];
 };
}
export function plane(fit){
 const {w,h}=SET.wall;
 return fit==='contain'?{w,h:w/IMAGE,u:1,v:1}:{w,h,u:(w/h)/IMAGE,v:1};
}
function clip(poly,dim,edge,sign){
 const out=[];if(!poly.length)return out;
 let a=poly.at(-1),ain=sign*(a[dim]-edge)>=0;
 for(const b of poly){const bin=sign*(b[dim]-edge)>=0;
  if(ain!==bin){const t=(edge-a[dim])/(b[dim]-a[dim]);out.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}
  if(bin)out.push(b);a=b;ain=bin;
 }
 return out;
}
export function analyze(camera,fit,mc=SET.mc){
 const project=cameraProjection(camera);
 const {w,h}=plane(fit),wall=SET.wall,lo=(wall.h-h)/2,hi=lo+h;
 let poly=[[wall.x-w/2,lo],[wall.x+w/2,lo],[wall.x+w/2,hi],[wall.x-w/2,hi]].map(([x,z])=>project(x,wall.y,z));
 for(const [d,e,s] of [[0,0,1],[0,1,-1],[1,0,1],[1,1,-1]])poly=clip(poly,d,e,s);
 let a=0;poly.forEach(([x,y],i)=>{const [nx,ny]=poly[(i+1)%poly.length];a+=x*ny-y*nx;});
 const [headX,head,depth]=project(mc.x,mc.y,SET.mc.head);
 return {width:depth*SET.cam.sensor/camera.focal/1000,headX,head,coverage:Math.min(1,Math.abs(a)*.5)};
}
