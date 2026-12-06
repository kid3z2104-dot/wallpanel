import {SET,plane,cameraProjection,analyze,DEFAULT_CAMERA,LIMITS,positionFor} from './geometry.mjs';
const $=id=>document.getElementById(id);
const vi=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:1});
const metres=new Intl.NumberFormat('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2});
const viewButtons=[...document.querySelectorAll('[data-view][aria-pressed]')];
const tableRows=[
 ['MC',SET.mc,'0°','Ngồi · đỉnh đầu 1.180 mm'],
 ['Bàn MC',SET.table,'0°','2.500 × 1.250 mm'],
 ['Cam A · Blackmagic Studio Camera 6K Pro',SET.cam,'180° / 12°','32 mm · 16:9'],
 ...SET.lights.map(l=>[l.name,l,l.yaw+'° / '+l.tilt+'°',l.power+'% · '+l.cct+' K'])
];
for(const [name,p,a,settings] of tableRows){const tr=document.createElement('tr');for(const label of [name,p.x+' / '+p.y,p.h??'—',a,settings]){const c=document.createElement('td');c.textContent=label;tr.append(c);}$('coordinates').append(tr);}
let view='camera',render=null;
const original=()=>({mc:{x:SET.mc.x,y:SET.mc.y},table:{x:SET.table.x,y:SET.table.y}});
let layout=original();
const cameraState=()=>({focal:Number($('focal').value),pan:Number($('pan').value),tilt:Number($('tilt').value)});
function syncPlan(c){
 const {mc,table}=layout;
 for(const [kind,marker] of [['mc','planMc'],['table','planTable']]){
  $(marker).setAttribute('transform','translate('+layout[kind].x+' '+layout[kind].y+')');
  for(const axis of ['x','y']){const input=$(kind+axis.toUpperCase());if(document.activeElement!==input)input.value=layout[kind][axis];}
 }
 const ray=Math.atan(SET.cam.sensor/(2*c.focal)), pan=c.pan*Math.PI/180;
 function point(a){return [SET.cam.x+4800*Math.sin(a),SET.cam.y-4800*Math.cos(a)];}
 $('planFov').setAttribute('points',[[SET.cam.x,SET.cam.y],point(pan-ray),point(pan+ray)].map(p=>p.join(',')).join(' '));
}
function update(){
 const c=cameraState(),f=c.focal,mode=$('fit').value,a=analyze(c,mode,layout.mc);
 $('focalValue').textContent=f+' mm';
 $('panValue').textContent=c.pan===0?'0°':Math.abs(c.pan)+'° '+(c.pan>0?'phải':'trái');
 $('tiltValue').textContent=c.tilt===0?'0°':Math.abs(c.tilt)+'° '+(c.tilt>0?'xuống':'lên');
 $('width').textContent=metres.format(a.width)+' m';
 $('headroom').textContent=a.headX<0||a.headX>1||a.head>1?'Ngoài khung':a.head<0?'Cắt đỉnh đầu':vi.format(100*a.head)+'%';
 $('coverage').textContent=vi.format(a.coverage>.9999?100:Math.min(99.9,100*a.coverage))+'%';
 $('coverage').dataset.status=a.coverage>.9999?'ok':'warn';
 $('coverageNote').textContent=a.coverage>.9999?'Ảnh phủ kín khung theo hình học, chưa tính vật che.':'Khung còn phần ngoài vùng ảnh. Thử chỉnh góc Cam A hoặc zoom.';
 $('fitNote').textContent=mode==='cover'?'Giữ tỷ lệ ảnh, cắt khoảng 12,5% ở mỗi mép trái/phải để lấp đầy phông.':'Giữ đủ ảnh, thừa khoảng 31 cm ở mỗi mép trên/dưới mặt phông.';
 $('frameLabel').textContent={camera:'CAM A · '+f+' mm',background:'ẢNH GỐC · 2000 × 1250',reference:'HỒ SƠ · CAM A 32 mm'}[view];
 syncPlan(c);
 if(render&&view==='camera')render(c,mode);
}
function switchView(v){
 view=v;$('stage').dataset.view=v;
 for(const b of viewButtons)b.setAttribute('aria-pressed',String(b.dataset.view===v));
 const still=$('still');still.src=v==='reference'?'media/camera-reference.jpg':'media/background.jpg';
 still.alt=v==='reference'?'Khung Cam A phông xanh, trích hồ sơ trang 4':'Ảnh phông đá hình học và đèn viền';
 still.hidden=v==='camera'&&!!render;
 $('fallback').hidden=v!=='camera'||!!render;
 $('guides').hidden=v!=='camera'||!$('toggleGuides').checked||!render;
 $('toggleGuides').disabled=v!=='camera'||!render;
 $('caption').textContent={camera:render?'Mô phỏng phối cảnh theo Cam A · 16:9':'Ảnh phông gốc · mô phỏng 3D không khả dụng',background:'Ảnh phông anh gửi · xem trọn ảnh, không cắt',reference:'Hồ sơ trang 4 · thiết lập gốc với phông xanh'}[v];
 update();
}
for(const b of viewButtons)b.addEventListener('click',()=>switchView(b.dataset.view));
const refreshView=()=>{if(view!=='camera')switchView('camera');else update();};
for(const el of [$('focal'),$('pan'),$('tilt'),$('fit')])el.addEventListener(el.id==='fit'?'change':'input',refreshView);
$('toggleGuides').addEventListener('change',()=>{$('guides').hidden=!$('toggleGuides').checked||view!=='camera'||!render;});
function syncInputs(){
 for(const k of ['mc','table'])for(const a of ['x','y'])$(k+a.toUpperCase()).value=layout[k][a];
}
$('reset').addEventListener('click',()=>{
 for(const k of ['focal','pan','tilt'])$(k).value=DEFAULT_CAMERA[k];
 layout=original();syncInputs();
 $('fit').value='cover';$('toggleGuides').checked=true;switchView('camera');
});
function move(kind,x,y){
 layout[kind]=positionFor(kind,x,y);refreshView();
}
for(const k of ['mc','table'])for(const a of ['x','y']){
 const el=$(k+a.toUpperCase());
 [el.min,el.max]=LIMITS[k][a];
 const apply=commit=>{
  const n=el.valueAsNumber;
  if(Number.isFinite(n)&&(commit||n>=Number(el.min)&&n<=Number(el.max)))
   move(k,a==='x'?n:layout[k].x,a==='y'?n:layout[k].y);
  if(commit)el.value=layout[k][a];
 };
 el.addEventListener('input',()=>apply(false));
 el.addEventListener('blur',()=>apply(true));
 el.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();apply(true);el.blur();}});
}
const svg=$('plan');let drag=null;
function mapPoint(e){const p=svg.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(svg.getScreenCTM().inverse());}
for(const marker of svg.querySelectorAll('[data-move]')){
 marker.addEventListener('pointerdown',e=>{
  if(e.button!==0||drag)return;
  const p=mapPoint(e),kind=marker.dataset.move;
  drag={kind,dx:layout[kind].x-p.x,dy:layout[kind].y-p.y,id:e.pointerId};
  marker.setPointerCapture(e.pointerId);e.preventDefault();
 });
 marker.addEventListener('pointermove',e=>{
  if(!drag||e.pointerId!==drag.id)return;
  const p=mapPoint(e);move(drag.kind,p.x+drag.dx,p.y+drag.dy);
 });
 for(const event of ['pointerup','pointercancel','lostpointercapture'])marker.addEventListener(event,e=>{if(drag?.id===e.pointerId)drag=null;});
 marker.addEventListener('keydown',e=>{
  const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!dir)return;
  e.preventDefault();const k=marker.dataset.move,p=layout[k],d=e.shiftKey?100:25;
  move(k,p.x+dir[0]*d,p.y+dir[1]*d);
 });
}
for(const light of SET.lights){
 const circle=document.createElementNS('http://www.w3.org/2000/svg','circle');
 for(const [k,v] of Object.entries({cx:light.x,cy:light.y,r:115,fill:'#a9b790',stroke:'#e2e9cd','stroke-width':19}))circle.setAttribute(k,v);
 $('planLights').append(circle);
}
function viewport(){
 const host=$('viewport'),canvas=document.createElement('canvas');
 canvas.setAttribute('role','img');
 canvas.setAttribute('aria-label','Mô phỏng phối cảnh Cam A, MC và phông mới');
 const ctx=canvas.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas unavailable');
 host.append(canvas);
 const art=new Image(),mcArt=new Image();let camera=DEFAULT_CAMERA,mode='cover',pending=0;
 function schedule(){if(!pending)pending=requestAnimationFrame(()=>{pending=0;frame();});}
 function frame(){
  if(view!=='camera'||!host.clientWidth||!host.clientHeight)return;
  const d=Math.min(devicePixelRatio||1,2), W=Math.round(host.clientWidth*d),H=Math.round(host.clientHeight*d);
  if(canvas.width!==W||canvas.height!==H){canvas.width=W;canvas.height=H;}
  const project=cameraProjection(camera);
  const pt=([x,y,h])=>{const [a,b]=project(x,y,h);return [a*W,b*H];};
  function path(points){
   // Clip world polygons against the near plane before projecting.
   const near=40, visible=[];
   let a=points.at(-1),ad=project(...a)[2];
   for(const b of points){
    const bd=project(...b)[2];
    if((ad>=near)!==(bd>=near)){
     const t=(near-ad)/(bd-ad);visible.push(a.map((v,i)=>v+(b[i]-v)*t));
    }
    if(bd>=near)visible.push(b);
    a=b;ad=bd;
   }
   ctx.beginPath();visible.forEach((p,i)=>{const [x,y]=pt(p);if(i)ctx.lineTo(x,y);else ctx.moveTo(x,y);});ctx.closePath();
  }
  function fill(points,color){path(points);ctx.fillStyle=color;ctx.fill();}
  function rect(x,z,lo,hi,w){return [[x-w/2,z,hi],[x+w/2,z,hi],[x+w/2,z,lo],[x-w/2,z,lo]];}
  // Camera has no roll and the surfaces this method draws are parallel to the wall.
  // Thin horizontal strips preserve the projective scale as the pitch changes depth by row.
  function texture(img,x,z,lo,hi,w,u){
   if(!img.complete||!img.naturalWidth)return;
   if(camera.pan!==0){
    const quad=rect(x,z,lo,hi,w).map(pt),xx=quad.map(v=>v[0]),yy=quad.map(v=>v[1]);
    if(Math.min(...xx)>W||Math.max(...xx)<0||Math.min(...yy)>H||Math.max(...yy)<0)return;
    const columns=8,rows=48,U=img.naturalWidth*u/columns,V=img.naturalHeight/rows;
    const srcX=(1-u)*img.naturalWidth/2;
    ctx.save();path(rect(x,z,lo,hi,w));ctx.clip();
    for(let iy=0;iy<rows;iy++)for(let ix=0;ix<columns;ix++){
     const xl=x-w/2+w*ix/columns,xr=xl+w/columns,top=hi-(hi-lo)*iy/rows,bot=top-(hi-lo)/rows;
     const A=pt([xl,z,top]),B=pt([xr,z,top]),D=pt([xl,z,bot]);
     const a=B[0]-A[0],b=B[1]-A[1],c=D[0]-A[0],d=D[1]-A[1];
     ctx.setTransform(a,b,c,d,A[0],A[1]);
     const ox=0.7/Math.max(Math.hypot(a,b),1),oy=0.7/Math.max(Math.hypot(c,d),1);
     ctx.drawImage(img,srcX+ix*U,iy*V,U,V,-ox,-oy,1+2*ox,1+2*oy);
    }
    ctx.restore();return;
   }
   const [,yt]=pt([x-w/2,z,hi]),[,yb]=pt([x-w/2,z,lo]);
   if(yt>=H||yb<=0)return;
   const N=Math.min(360,Math.max(32,Math.ceil(yb-yt))),srcX=(1-u)*img.naturalWidth/2,srcW=u*img.naturalWidth;
   ctx.save();path(rect(x,z,lo,hi,w));ctx.clip();
   // Per-tile overlap removes gaps from subpixel rasterization of rows.
   for(let i=0;i<N;i++){
    const a=hi-(hi-lo)*i/N,b=hi-(hi-lo)*(i+1)/N,mid=(a+b)/2;
    const [left]=pt([x-w/2,z,mid]),[right]=pt([x+w/2,z,mid]),[,top]=pt([x,z,a]),[,bot]=pt([x,z,b]);
    if(top>=H||bot<=0)continue;
    ctx.drawImage(img,srcX,img.naturalHeight*i/N,srcW,img.naturalHeight/N,left-.55,top-.45,right-left+1.1,bot-top+.9);
   }
   ctx.restore();
  }
  ctx.fillStyle='#13100e';ctx.fillRect(0,0,W,H);
  const floor=ctx.createLinearGradient(0,H*.55,0,H);floor.addColorStop(0,'#201912');floor.addColorStop(1,'#11100e');
  fill([[0,0,0],[4000,0,0],[4000,3700,0],[0,3700,0]],floor);
  const wall=SET.wall,p=plane(mode);
  fill(rect(wall.x,wall.y,0,wall.h,wall.w),'#211a14');
  texture(art,wall.x,wall.y,(wall.h-p.h)/2,(wall.h+p.h)/2,p.w,p.u);
  const mc={...SET.mc,...layout.mc};const tb={...SET.table,...layout.table};
  const drawMC=()=>{const cy=mc.y-120;fill([[mc.x-245,cy,560],[mc.x-245,cy,873],[mc.x-214,cy,917],[mc.x-125,cy,934],[mc.x+125,cy,934],[mc.x+214,cy,917],[mc.x+245,cy,873],[mc.x+245,cy,560]],'#3d2c27');
  texture(mcArt,mc.x,mc.y,674,mc.head,380,1);
  };
  const drawTable=()=>{const ph=719,hw=tb.w/2,hd=tb.d/2,R=235;
  for(const dx of [-660,660])fill(rect(tb.x+dx,tb.y+100,0,ph,105),'#64594e80');
  const glass=ctx.createLinearGradient(0,H*.63,0,H);glass.addColorStop(0,'#a7b8b542');glass.addColorStop(1,'#b8b2a53a');
  const corners=[[-hw+R,-hd],[hw-R,-hd],[hw,-hd+R],[hw,hd-R],[hw-R,hd],[-hw+R,hd],[-hw,hd-R],[-hw,-hd+R]];
  const g=corners.map(([x,y])=>[tb.x+x,tb.y+y,ph]);fill(g,glass);ctx.strokeStyle='#c6cec58a';ctx.lineWidth=1.2*d;ctx.stroke();
  const m={...SET.monitor,x:SET.monitor.x+(tb.x-SET.table.x),y:SET.monitor.y+(tb.y-SET.table.y)};
  fill([[m.x-129,m.y-82,m.h+4],[m.x+129,m.y-82,m.h+4],[m.x+129,m.y+83,m.h+4],[m.x-129,m.y+83,m.h+4]],'#161514');
  fill(rect(m.x,m.y,m.h,m.h+130,55),'#262420');
  fill(rect(m.x,m.y+20,m.h+73,m.h+439,614),'#141313');
  fill(rect(m.x,m.y+26,m.h+87,m.h+427,588),'#080808');
  };
  if(mc.y<tb.y){drawMC();drawTable();}else{drawTable();drawMC();}
 }
 art.addEventListener('load',frame);mcArt.addEventListener('load',frame);
 art.addEventListener('error',()=>{$('caption').textContent='Không tải được ảnh phông. Kiểm tra lại kết nối.';});
 art.src='media/background.jpg';mcArt.src='media/mc.png';
 new ResizeObserver(schedule).observe(host);
 return (next,fit)=>{camera=next;mode=fit;schedule();};
}
try{render=viewport();}catch(e){console.warn('Không thể vẽ mô phỏng camera',e);$('viewport').replaceChildren();}
switchView('camera');
