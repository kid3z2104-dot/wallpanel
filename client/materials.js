(function(root){'use strict';
const catalog=[{id:'plaster',name:'Vữa khoáng / limewash',note:'Loang khoáng mềm, hạt mịn; không giả lập lớp tường bóng.'},{id:'travertine',name:'Travertine mài mờ',note:'Dải khoáng và lỗ rỗ nhỏ; tránh vân mạnh ngay sau mặt.'},{id:'oak',name:'Gỗ sồi theo thớ',note:'Thớ dọc và biến thiên sợi; bề mặt in không thành gỗ thật.'},{id:'brushed',name:'Kim loại xước',note:'Sợi xước định hướng; highlight chỉ là minh họa.'},{id:'fabric',name:'Vải dệt / linen',note:'Thớ ngang-dọc và bóng nếp; kiểm tra moiré trên video.'},{id:'paint',name:'Sơn mịn',note:'Hạt rất nhẹ, độ bóng thấp; dùng cho vùng yên.'}];
let factory=null;const cache=new Map();
function setCanvasFactory(fn){factory=fn;cache.clear();}
function canvas(n){const c=factory?factory(n,n):typeof document!=='undefined'?document.createElement('canvas'):null;if(!c)return null;c.width=n;c.height=n;return c;}
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const hash=(x,y,seed)=>{let n=Math.imul(x+seed*101,374761393)^Math.imul(y+seed*17,668265263);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;};
function noise(u,v,n,seed){const px=u*n,py=v*n,x=Math.floor(px),y=Math.floor(py),fx=px-x,fy=py-y,sx=fx*fx*(3-2*fx),sy=fy*fy*(3-2*fy),h=(xx,yy)=>hash((xx%n+n)%n,(yy%n+n)%n,seed);const a=h(x,y)+(h(x+1,y)-h(x,y))*sx,b=h(x,y+1)+(h(x+1,y+1)-h(x,y+1))*sx;return a+(b-a)*sy;}
function value(type,u,v,seed,x,y,n){const a=noise(u,v,4,seed)-.5,b=noise(u,v,16,seed+1)-.5,grain=hash(x,y,seed+19)-.5;let z;
if(type==='plaster')z=a*.45+b*.16+(noise(u,v,64,seed+4)-.5)*.12+grain*.08;
else if(type==='travertine'){z=a*.19+Math.sin(v*Math.PI*12+a*3)*.075+b*.08+grain*.045;const cx=Math.floor(u*32),cy=Math.floor(v*32),r=.05+hash(cx,cy,seed+3)*.15,dx=(u*32-cx-.25-hash(cx,cy,seed+5)*.5)*.8,dy=v*32-cy-.25-hash(cx,cy,seed+6)*.5,d=Math.hypot(dx,dy);if(d<r)z-=.3*(1-d/r);else if(d<r+.035)z+=.045*(1-(d-r)/.035);}
else if(type==='oak'){const warp=Math.sin(v*Math.PI*2)*.16+noise(u,v,4,seed)*.2;z=Math.sin((u*12+warp)*Math.PI*2)*.09+Math.sin((u*74+warp*3)*Math.PI*2)*.03+a*.19+b*.045+grain*.04;}
else if(type==='brushed')z=(hash(x,0,seed)-.5)*.20+(hash(Math.floor(x/3),0,seed+2)-.5)*.05+grain*.045+a*.045;
else if(type==='fabric'){const weft=Math.cos(u*Math.PI*256),warp=Math.cos(v*Math.PI*256);z=(weft+warp)*.045+weft*warp*.025+a*.065+grain*.055;}
else z=a*.045+b*.025+grain*.035;
return clamp(.5+z,0,1);}
function tile(type,n=384,seed=19){const id=type+':'+n+':'+seed;if(cache.has(id)){const c=cache.get(id);cache.delete(id);cache.set(id,c);return c;}const c=canvas(n);if(!c)return null;const ctx=c.getContext('2d'),pixels=ctx.createImageData(n,n);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const z=Math.round(value(type,x/n,y/n,seed,x,y,n)*255),i=(y*n+x)*4;pixels.data[i]=z;pixels.data[i+1]=z;pixels.data[i+2]=z;pixels.data[i+3]=255;}ctx.putImageData(pixels,0,0);cache.set(id,c);if(cache.size>12){const k=cache.keys().next().value;const old=cache.get(k);cache.delete(k);old.width=1;}return c;}
function kind(m,q){if(!q)return m.s.wallMaterial||'plaster';if(m.s.panelMaterial&&m.s.panelMaterial!=='auto')return m.s.panelMaterial;if(m.s.preset==='oak')return 'oak';if(m.s.preset==='arch'&&q.kind==='rect'&&q.w<2)return'oak';if(m.s.preset==='graphite')return q.w<3?'brushed':'paint';return{arch:'plaster',stone:'travertine',sage:'paint',merlot:'fabric',wave:'paint',drape:'fabric'}[m.s.preset]||'plaster';}
const mix=(a,b,t)=>'#'+a.slice(1).match(/../g).map((v,i)=>Math.round(parseInt(v,16)*(1-t)+parseInt(b.slice(1).match(/../g)[i],16)*t).toString(16).padStart(2,'0')).join('');
function stops(type,color,finish='matte',background=false){if(background)return[[0,mix(color,'#ffffff',.06)],[.55,color],[1,mix(color,'#172622',.055)]];
if(type==='brushed')return[[0,mix(color,'#151d20',.20)],[.19,color],[.38,mix(color,'#fff6dd',finish==='matte'?.23:.46)],[.52,color],[1,mix(color,'#151d20',.16)]];
if(type==='fabric')return[[0,mix(color,'#13221c',.18)],[.28,color],[.47,mix(color,'#ffffff',.09)],[.73,color],[1,mix(color,'#13221c',.17)]];
return[[0,mix(color,'#ffffff',.07)],[.32,color],[1,mix(color,'#172622',type==='oak'?.09:.07)]];
}
function fill(ctx,m,q,color,{production=false,quality='preview',base=false}={}){const bounds=q||{x:0,y:0,w:m.W,h:m.H},type=kind(m,q),s=m.s,realistic=s.realistic!==false;if(!realistic){ctx.fillStyle=color;ctx.fillRect(bounds.x-(base?0:bounds.w),bounds.y-(base?0:bounds.h),bounds.w*(base?1:3),bounds.h*(base?1:3));return;}
const gradient=ctx.createLinearGradient(bounds.x,bounds.y,bounds.x+bounds.w,bounds.y+(base?bounds.h:0));for(const [at,col] of stops(type,color,s.finish,base))gradient.addColorStop(at,col);ctx.fillStyle=gradient;ctx.fillRect(bounds.x-(base?0:bounds.w),bounds.y-(base?0:bounds.h),bounds.w*(base?1:3),bounds.h*(base?1:3));
const strength=clamp((s.textureStrength??40)/100,0,1)*(base?.58:1);if(strength<=0)return;const size=production||quality==='final'?1024:quality==='draft'?128:384,texture=tile(type,size,19);if(!texture)return;const scale=(s.textureScale??100)/100,period=12*scale,pattern=ctx.createPattern(texture,'repeat');if(!pattern)return;pattern.setTransform({a:period/size,b:0,c:0,d:period/size,e:0,f:0});ctx.save();ctx.globalAlpha=strength;ctx.globalCompositeOperation='soft-light';ctx.fillStyle=pattern;ctx.fillRect(bounds.x-(base?0:bounds.w),bounds.y-(base?0:bounds.h),bounds.w*(base?1:3),bounds.h*(base?1:3));ctx.restore();
}
function definition(type,{size=1024,scale=100}={}){const c=tile(type,size,19);return c?{type,periodCm:12*scale/100,pixels:size,dataUrl:c.toDataURL('image/png')}:null;}
const api={catalog,setCanvasFactory,tile,kind,stops,fill,definition};if(typeof module!=='undefined')module.exports=api;else root.WallMaterials=api;
})(typeof window!=='undefined'?window:globalThis);
