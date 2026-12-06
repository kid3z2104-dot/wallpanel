'use strict';
(() => {
 const byId = id => document.getElementById(id);
 const items = [
  {id:'carved-slats',title:'Lam gỗ vát khối',note:'Dùng lam espresso vát nhẹ ở hai biên, xen khe âm tối. Giãn nhịp để phông không rối khi lên hình.',design:'Use widely spaced vertical espresso walnut fins with occasional shallow sculpted bevels, deep matte shadow gaps and subtle wood grain. Place these accents on the side panels only.'},
  {id:'bronze-walnut',title:'Panel gỗ bo · nẹp bronze',note:'Panel gỗ cạnh bo, vân dọc và nẹp đồng mờ. Giữ nẹp mảnh, tránh kẻ một đường sáng sau đầu MC.',design:'Use rounded smoked-walnut panel edges with vertical grain, occasional thin brushed-bronze inlays and fine fluted transitions on the outer wings. Bronze is matte and never crosses behind the presenter.'},
  {id:'curved-panels',title:'Panel lượn · khe hắt',note:'Tham chiếu 3DBrute, Wall Panel Decor 141. Chỉ lấy nguyên lý mặt lượn và khe sáng dịu, không bê nguyên bố cục.',design:'Use a few broad concave satin stone panels and soft recessed warm light in side joints. Create original panel geometry, not a copy of a catalog model.'},
  {id:'stone-wave',title:'Phù điêu sóng đá',note:'Tham chiếu 3dsky. Lấy nhịp sóng và bóng đổ, giảm số rãnh rồi chuyển ra hai bên vùng MC.',design:'Use sparse flowing relief grooves inspired by carved stone, with soft contact shadows and controlled edge lighting. Keep relief low and on the side wings rather than behind the presenter.'}
 ];
 const finish='Front elevation of an original quiet-luxury livestream wall decal, 4000 × 2000 mm design target, 2:1, no perspective skew. Photorealistic stone and wood with fine surface texture, matte dark espresso palette, clear panel layers, shadows that read at Cam A. Leave a calm, low-contrast center behind the presenter; keep signature motifs below 1600 mm from finished floor. If creating a separate Cam A mockup, keep the glass desk and host unchanged; show only the wall, no floor or floor return; exclude floor, people, furniture and logos from the wall print artwork. No vector look, no glossy gold, no dense patterns.';
 const promptFor = item => item.design+' '+finish;
 const key='deka.wall.reference-pack.v1';
 const isImage = v => typeof v==='string' && /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/.test(v);
 function parse(data) {
  if(data?.schema!=='deka-wall-reference-pack/v1'||!data.images||typeof data.images!=='object')throw Error('invalid');
  const entries=Object.keys(data.images);
  if(entries.length!==items.length||!items.every(item=>isImage(data.images[item.id])))throw Error('invalid');
  return Object.fromEntries(items.map(item=>[item.id,data.images[item.id]]));
 }
 let photos={};
 try { const saved=localStorage.getItem(key); if(saved) photos=parse(JSON.parse(saved)); } catch {}
 const dialog=byId('resourceDialog'), pic=byId('resourceImage'), prompt=byId('resourcePrompt');
 function show(item) {
  byId('resourceTitle').textContent=item.title;byId('resourceNote').textContent=item.note;
  pic.hidden=!photos[item.id];if(photos[item.id])pic.src=photos[item.id];else pic.removeAttribute('src');
  pic.alt=item.title;prompt.value=promptFor(item);byId('copyStatus').textContent='';dialog.showModal();
 }
 function render() {
  byId('resourceGrid').replaceChildren(...items.map(item=>{
   const button=document.createElement('button');button.type='button';
   if(photos[item.id]){const img=document.createElement('img');img.src=photos[item.id];img.alt='';button.append(img);}
   const label=document.createElement('span');label.textContent=item.title;button.append(label);button.addEventListener('click',()=>show(item));return button;
  }));
 }
 byId('resourceImport').addEventListener('change',async event=>{
  const input=event.currentTarget,file=input.files[0];input.value='';if(!file)return;
  const status=byId('resourceStatus');status.hidden=false;
  try{
   if(file.size>4*1024*1024)throw Error('too large');
   const raw=await file.text();const latest=parse(JSON.parse(raw));photos=latest;render();
   try{localStorage.setItem(key,JSON.stringify({schema:'deka-wall-reference-pack/v1',images:latest}));status.textContent='Đã nhập 4 ảnh và lưu trên thiết bị này.';}
   catch{status.textContent='Đã mở 4 ảnh cho phiên này. Thiết bị không cho lưu để mở lại.';}
  }catch{status.textContent='Không đọc được gói. Hãy chọn tệp .json tài nguyên DEKA Wall (tối đa 4 MB).';}
 });
 byId('resourceCopy').addEventListener('click',async()=>{
  const status=byId('copyStatus');
  try{await navigator.clipboard.writeText(prompt.value);status.textContent='Đã sao chép prompt.';}
  catch{prompt.focus();prompt.select();status.textContent='Đã chọn prompt. Bấm Sao chép để lấy nội dung.';}
 });
 render();
})();
