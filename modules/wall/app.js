'use strict';
const $=id=>document.getElementById(id);
const designs={
 '1':['Khung đá âm','Đá than mặt lớn, hai dải gỗ và ánh hắt ở mép. Gần tinh thần ảnh ref tối nhất.'],
 '2':['Vòm lửng, sóng đá','Vòm tối và sóng đá lùi sang hai mép, giữ vùng sau mặt MC yên.'],
 '3':['Chữ V tách cánh','Hai mảng đá chéo mở ra ngoài; không có đỉnh sáng phía sau đầu MC.']
};
const tiles=[...document.querySelectorAll('[data-choice]')];
const modes=[...document.querySelectorAll('[data-mode][aria-pressed]')];
let chosen='2',mode='camera',custom=null;
function render(){
 for(const b of tiles)b.setAttribute('aria-pressed',String(b.dataset.choice===chosen));
 for(const b of modes)b.setAttribute('aria-pressed',String(b.dataset.mode===mode));
 $('stage').dataset.mode=mode;
 const src=chosen==='custom'?custom:'media/wall-'+chosen+'.svg';
 if($('wall').getAttribute('src')!==src)$('wall').src=src;
 $('wall').alt=chosen==='custom'?'Ảnh phông riêng':'Minh họa mẫu '+designs[chosen][0];
 $('description').textContent=chosen==='custom'?'Đang thử ảnh riêng. Trong khung live, ảnh được cắt để lấp vùng phông; toàn vách giữ nguyên tỷ lệ.':designs[chosen][1];
 $('stageLabel').textContent=mode==='camera'?'MOCKUP · CAM A':'WALL · 4.000 × 2.500 MM';
 $('cap').textContent=mode==='camera'?'MC mẫu và bàn kính giữ cùng vị trí.':'Minh họa bố cục toàn vách, chưa phải file in.';
 $('guides').hidden=!$('guide').checked||mode!=='camera';
 $('guide').disabled=mode!=='camera';
 $('wall').style.filter='brightness('+Number($('exposure').value)/100+')';
 $('brightness').value=$('exposure').value+'%';
}
for(const b of tiles)b.addEventListener('click',()=>{chosen=b.dataset.choice;render();});
for(const b of modes)b.addEventListener('click',()=>{mode=b.dataset.mode;render();});
$('guide').addEventListener('change',render);$('exposure').addEventListener('input',render);
$('reset').addEventListener('click',()=>{chosen='2';mode='camera';$('guide').checked=false;$('exposure').value=100;render();});
$('fabricBtn').addEventListener('click',()=>$('fabric').showModal());
$('installBtn').addEventListener('click',()=>$('install').showModal());
$('upload').addEventListener('change',()=>{
 const file=$('upload').files[0];if(!file)return;
 if(!['image/png','image/jpeg','image/webp','image/svg+xml'].includes(file.type)||file.size>20*1024*1024){$('status').textContent='Dùng PNG, JPG, WebP hoặc SVG, tối đa 20 MB.';return;}
 const url=URL.createObjectURL(file),test=new Image();
 test.onload=()=>{if(custom)URL.revokeObjectURL(custom);custom=url;chosen='custom';$('status').textContent='Đang xem ảnh riêng trên thiết bị.';render();};
 test.onerror=()=>{URL.revokeObjectURL(url);$('status').textContent='Không mở được ảnh này.';};
 test.src=url;
});
render();
