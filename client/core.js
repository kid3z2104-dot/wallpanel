(function(root){
'use strict';
function plan(s){
 s={bleed:0,margin:0,...s};const native=s.renderTarget==='native',geometryVersion=s.geometryVersion===4?4:5;
 if(s.height>200)throw Error('Chiều cao tường tối đa 200 cm (2 m).');
 const positive=['width','height','roll','length','ppi','labelSize','tile'];
 for(const k of positive)if(!Number.isFinite(s[k])||s[k]<=0)throw Error('Thông số phải là số dương: '+k);
 for(const k of ['left','right','overlap','aiOverlap','bleed','margin'])if(!Number.isFinite(s[k])||s[k]<0)throw Error('Thông số không hợp lệ: '+k);
 if(s.width>5000||s.height>5000||s.left>5000||s.right>5000)throw Error('Kích thước mỗi mặt tối đa 5.000 cm.');
 if(s.ppi>300||s.labelSize>10||s.roll>500||s.length>1000)throw Error('Thông số vượt giới hạn hỗ trợ.');
 if(!['inside','wrap'].includes(s.layout)||!['band','image','none'].includes(s.labelPlace))throw Error('Bố trí không hợp lệ.');
 if(!Number.isInteger(s.tile)||!Number.isInteger(s.aiOverlap))throw Error('Tile và overlap AI phải là số pixel nguyên.');
 if(s.aiOverlap>=s.tile)throw Error('Overlap AI phải nhỏ hơn kích thước tile.');
 const total=s.layout==='wrap'?s.width+s.left+s.right:s.width;
 const main=s.layout==='wrap'?s.width:s.width-s.left-s.right;
 if(main<=0)throw Error('Tổng chiều ngang phải lớn hơn tổng hai side.');
 const W=Math.round(total/2.54*s.ppi),H=Math.round(s.height/2.54*s.ppi);
 if(W<1||H<1)throw Error('Kích thước phải đạt ít nhất một pixel.');
 const dx=W/total,dy=H/s.height,overX=Math.round(s.overlap*dx),bleedX=Math.round(s.bleed*dx),bleedY=Math.round(s.bleed*dy),marginX=Math.round(s.margin*dx),marginY=Math.round(s.margin*dy);
 const bandPx=s.labelPlace==='band'?Math.round((s.labelSize+1)*dy):0,band=bandPx/dy;
 // Production panels are full-height vertical strips only. Never create horizontal cuts.
 const fileHeightPx=H+bandPx+2*(bleedY+marginY),requiredLength=fileHeightPx/dy;
 if(fileHeightPx>Math.floor(s.length*dy+1e-8))throw Error('Dải đứng cần chiều dài '+requiredLength.toFixed(2)+' cm (cao tường + bleed, lề, dải số), vượt giới hạn '+s.length+' cm. Tăng chiều dài tối đa; app không chia ngang.');
 if(fileHeightPx>15900){const ppiLimit=Math.floor(15900*2.54/(s.height+(s.labelPlace==='band'?s.labelSize+1:0)+2*(s.bleed+s.margin)));throw Error('Dải đứng nguyên chiều cao vượt giới hạn pixel. Giảm độ phân giải xuống không quá '+ppiLimit+' PPI; app không cắt thành hàng ngang.');}
 const maxW=Math.min(15900,Math.floor(s.roll*dx+1e-8),(native?Number.MAX_SAFE_INTEGER:Math.floor(58e6/fileHeightPx)))-2*(bleedX+marginX);
 if(maxW<=overX)throw Error('Bề rộng còn lại không đủ cho dải đứng và chồng mí. Giảm PPI hoặc chồng mí; app không chia ngang.');
 const regions=[];let cursor=0;
 for(const [code,name,requestedW] of [['L','Side trái',s.left],['M','Main panel',main],['R','Side phải',s.right]])if(requestedW>0){const requestedX=cursor,start=Math.round(cursor*dx);cursor+=requestedW;const end=Math.round(cursor*dx);if(end<=start)throw Error('Một mặt tường nhỏ hơn một pixel; tăng kích thước hoặc PPI.');regions.push({code,name,requestedX,x:start/dx,w:(end-start)/dx,requestedW,pxStart:start,pxEnd:end});}
 function count(size,limit,hasNext,over){let n=Math.max(1,Math.ceil(size/limit));while(Math.ceil(size/n)+((hasNext||n>1)?over:0)>limit){if(++n>1200||n>size)throw Error('Không thể chia tấm với khổ và chồng mí này.');}return n;}
 for(const r of regions)r.cols=count(r.pxEnd-r.pxStart,maxW,r.pxEnd<W,overX);
 const rows=1,panels=[],yEdges=[0,H];
 for(const r of regions){r.rows=rows;r.xEdges=Array.from({length:r.cols+1},(_,i)=>geometryVersion===4?r.pxStart+Math.round((r.pxEnd-r.pxStart)*i/r.cols):Math.round((r.requestedX+r.requestedW*i/r.cols)*dx));
 if(panels.length+r.cols*rows>1200)throw Error('Tối đa 1.200 tấm. Hãy tăng khổ vật liệu.');
 for(let row=0;row<rows;row++)for(let col=0;col<r.cols;col++){
 const x0=r.xEdges[col],x1=r.xEdges[col+1],y0=yEdges[row],y1=yEdges[row+1],ex=Math.min(W,x1+overX),ey=H;
 const renderX=x0-bleedX,renderY=y0-bleedY,renderW=ex-x0+2*bleedX,renderH=ey-y0+2*bleedY,pxW=renderW+2*marginX,pxH=renderH+2*marginY+bandPx;
 const id=r.code+'-'+String(row+1).padStart(2,'0')+'-'+String(col+1).padStart(2,'0');
 panels.push({id,region:r.code,row:row+1,col:col+1,x:x0/dx,y:y0/dy,coreW:(x1-x0)/dx,coreH:(y1-y0)/dy,printW:pxW/dx,printH:pxH/dy,imageH:(ey-y0)/dy,overlapRight:(ex-x1)/dx,overlapBottom:(ey-y1)/dy,band,bandPx,bleed:s.bleed,margin:s.margin,bleedX:bleedX/dx,bleedY:bleedY/dy,marginX:marginX/dx,marginY:marginY/dy,renderX,renderY,renderW,renderH,marginPx:marginX,marginPxX:marginX,marginPxY:marginY,pxX:x0,pxY:y0,pxCoreX1:x1,pxCoreY1:y1,pxCoreW:x1-x0,pxCoreH:y1-y0,pxImageX1:ex,pxImageY1:ey,pxW,pxImageH:renderH+2*marginY,pxH,trimOffsetPx:{x:marginX+bleedX,y:marginY+bleedY}});
 }}
 // Join adjacent strips using shared global integer coordinates, including region boundaries.
 const seams=[];const starts=new Map(panels.map(v=>[v.pxX+','+v.pxY,v]));
 for(const v of panels){v.neighbors={left:null,right:null,top:null,bottom:null};}
 for(const a of panels)for(const [axis,key] of [['x',a.pxCoreX1+',0']]){
 const b=starts.get(key);if(!b)continue;
 const right=axis==='x';a.neighbors[right?'right':'bottom']=b.id;b.neighbors[right?'left':'top']=a.id;
 const gx=Math.max(a.pxX,b.pxX),gy=Math.max(a.pxY,b.pxY),gw=Math.max(0,Math.min(a.pxImageX1,b.pxImageX1)-gx),gh=Math.max(0,Math.min(a.pxImageY1,b.pxImageY1)-gy);
 seams.push({id:a.id+'__'+b.id,axis,from:a.id,to:b.id,global:{x:gx,y:gy,w:gw,h:gh},fromFile:{x:gx-a.renderX+marginX,y:gy-a.renderY+marginY},toFile:{x:gx-b.renderX+marginX,y:gy-b.renderY+marginY},overlapCm:right?gw/dx:gh/dy,cutAtCm:right?a.pxCoreX1/dx:a.pxCoreY1/dy});
 }
 const result={geometryVersion,splitMode:'vertical-strips',renderTarget:native?'native':'browser',total,main,height:s.height,regions,panels,seams,widthPx:W,heightPx:H,ppi:s.ppi,ppiX:dx*2.54,ppiY:dy*2.54,pixelsPerCmX:dx,pixelsPerCmY:dy,area:total*s.height/1e4,printArea:panels.reduce((a,p)=>a+p.printW*p.printH/1e4,0),band,roundingMaxMm:5/Math.min(dx,dy)};
 result.audit=audit(result,s);if(!result.audit.ok)throw Error('Sơ đồ không hợp lệ: '+result.audit.errors.join('; '));return result;
}
function audit(p,s){const errors=[],rows=new Map();let covered=0;
 for(const v of p.panels){if(v.row!==1||v.pxY!==0||v.pxCoreY1!==p.heightPx||v.overlapBottom!==0)errors.push(v.id+' không phải dải đứng nguyên chiều cao');covered+=v.pxCoreW*v.pxCoreH;const key=v.pxY+','+v.pxCoreY1;(rows.get(key)||rows.set(key,[]).get(key)).push(v);
 if(v.printW>s.roll+1e-7||v.printH>s.length+1e-7)errors.push(v.id+' vượt khổ in');
 if((p.renderTarget!=='native'&&v.pxW*v.pxH>60e6)||Math.max(v.pxW,v.pxH)>16000)errors.push(v.id+' vượt bộ nhớ');
 if(Math.abs(v.pxW/v.printW-p.pixelsPerCmX)>1e-7||Math.abs(v.pxH/v.printH-p.pixelsPerCmY)>1e-7)errors.push(v.id+' sai tỷ lệ pixel');
 }
 let endY=0;for(const row of [...rows.values()].sort((a,b)=>a[0].pxY-b[0].pxY)){let endX=0;row.sort((a,b)=>a.pxX-b.pxX);if(row[0].pxY!==endY)errors.push('Hở hoặc trùng hàng');for(const v of row){if(v.pxX!==endX)errors.push('Hở hoặc trùng cột');endX=v.pxCoreX1;}if(endX!==p.widthPx)errors.push('Thiếu chiều ngang');endY=row[0].pxCoreY1;}
 if(endY!==p.heightPx||covered!==p.widthPx*p.heightPx)errors.push('Diện tích pixel chưa phủ đúng ảnh');
 const byId=new Map(p.panels.map(v=>[v.id,v]));for(const seam of p.seams){const a=byId.get(seam.from),b=byId.get(seam.to),g=seam.global;for(const [v,offset] of [[a,seam.fromFile],[b,seam.toFile]])if(offset.x<0||offset.y<0||offset.x+g.w>v.pxW||offset.y+g.h>v.marginPxY+v.renderH)errors.push('Tọa độ chồng mí ngoài tấm '+v.id);}
 return{ok:errors.length===0,errors,seamsChecked:p.seams.length,coveredPixels:covered,gaps:0,roundingMaxMm:p.roundingMaxMm,uniformPixelPitch:true};
}
function crop(iw,ih,ratio,fx,fy){let w=iw,h=ih;if(iw/ih>ratio)w=ih*ratio;else h=iw/ratio;return{x:(iw-w)*fx/100,y:(ih-h)*fy/100,w,h};}
function aiPlan(iw,ih,p,s){const c=crop(iw,ih,p.total/p.height,s.focusX,s.focusY),inputW=Math.max(1,Math.round(c.w)),inputH=Math.max(1,Math.round(c.h)),scale=Math.max(p.widthPx/inputW,p.heightPx/inputH),factor=scale<=1?1:scale<=2?2:scale<=4?4:Math.ceil(scale),step=s.tile-s.aiOverlap;
 function positions(size){const n=Math.max(1,Math.ceil((size-s.tile)/step)+1);return Array.from({length:n},(_,i)=>n===1?0:Math.round(i*(size-s.tile)/(n-1)));}
 const xs=positions(inputW),ys=positions(inputH),totalTiles=xs.length*ys.length,tiles=[];
 if(totalTiles<=8192)for(let row=0;row<ys.length;row++)for(let col=0;col<xs.length;col++){const x=xs[col],y=ys[row],w=Math.min(s.tile,inputW-x),h=Math.min(s.tile,inputH-y);tiles.push({id:'AI-'+String(row+1).padStart(3,'0')+'-'+String(col+1).padStart(3,'0'),row:row+1,col:col+1,input:{x,y,w,h},padding:{right:s.tile-w,bottom:s.tile-h},overlap:{left:col?xs[col-1]+s.tile-x:0,top:row?ys[row-1]+s.tile-y:0,right:col+1<xs.length?x+s.tile-xs[col+1]:0,bottom:row+1<ys.length?y+s.tile-ys[row+1]:0},upscaled:{x:x*factor,y:y*factor,w:w*factor,h:h*factor}});}
 return{version:2,croppedInput:c,normalizedInput:{width:inputW,height:inputH},requiredScale:scale,suggestedScale:factor,tile:s.tile,overlap:s.aiOverlap,strideMax:step,cols:xs.length,rows:ys.length,totalTiles,manifestComplete:tiles.length===totalTiles,tiles,stitch:{method:'weighted-overlap-add',normalizeWeights:true,discardPadding:true,intermediateWidth:inputW*factor,intermediateHeight:inputH*factor,resizeOnceAfterStitch:true},output:{width:p.widthPx,height:p.heightPx,ppi:s.ppi},note:'Kế hoạch tile tham khảo; batch thực tế được lập riêng ở Final Production. Chuẩn hóa crop về normalizedInput trước khi chia; upscale cùng model/thông số, hòa overlap có chuẩn hóa trọng số, bỏ padding, ghép toàn ảnh rồi resize một lần. Tối đa 8192 ô trong manifest; vượt giới hạn hãy tăng tile. Không phải tác vụ GPU đã chạy.'};}

function productionCrop(iw,ih,p,fx,fy){return iw===p.widthPx&&ih===p.heightPx?{x:0,y:0,w:iw,h:ih}:crop(iw,ih,p.total/p.height,fx,fy);}
const api={plan,crop,productionCrop,aiPlan,audit};if(typeof module!=='undefined')module.exports=api;else root.WallCore=api;
})(typeof window!=='undefined'?window:globalThis);
