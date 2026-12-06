(function(root){'use strict';
const get=id=>document.getElementById(id);let active='design',pendingUpload=false;
function isBusy(){return typeof busy!=='undefined'&&busy;}
function show(mode,{focus=false}={}){if(isBusy())return;const wasHidden=get('designLab').hidden;active=mode==='print'?'print':'design';for(const [key,tab,panel] of [['design','workTabDesign','designLab'],['print','workTabPrint','productionWorkspace']]){const selected=key===active;get(tab).setAttribute('aria-selected',String(selected));get(tab).tabIndex=selected?0:-1;get(panel).hidden=!selected;}if(active==='design'&&wasHidden&&typeof designRender==='function')designRender();if(focus)get(active==='print'?'workTabPrint':'workTabDesign').focus();try{localStorage.setItem('wallprint-workspace',active);}catch{}}
function tabKeys(button,buttons,activate){button.onkeydown=e=>{let i=buttons.indexOf(button);if(e.key==='ArrowRight')i=(i+1)%buttons.length;else if(e.key==='ArrowLeft')i=(i+buttons.length-1)%buttons.length;else if(e.key==='Home')i=0;else if(e.key==='End')i=buttons.length-1;else return;e.preventDefault();if(isBusy())return;activate(buttons[i]);buttons[i].focus();};}
const mainTabs=[get('workTabDesign'),get('workTabPrint')];for(const b of mainTabs){b.onclick=()=>show(b.id==='workTabPrint'?'print':'design');tabKeys(b,mainTabs,button=>show(button.id==='workTabPrint'?'print':'design'));}
const settingTabs=[get('tabCamera'),get('tabLook'),get('tabBuild')],panels=['designCamera','designLook','designBuild'];function activateSettings(button){if(isBusy())return;for(const [i,b] of settingTabs.entries()){const selected=b===button;b.setAttribute('aria-selected',String(selected));b.tabIndex=selected?0:-1;get(panels[i]).hidden=!selected;}}
for(const b of settingTabs){b.onclick=()=>activateSettings(b);tabKeys(b,settingTabs,activateSettings);}
function summary(){get('projectDimensions').textContent=current?fmt(current.p.total)+' × '+fmt(current.p.height)+' cm · '+current.p.panels.length+' dải đứng':'Kiểm tra thông số kích thước trước khi xuất';}
get('editDimensions').onclick=()=>{if(isBusy())return;show('print');get('width').focus();};
get('imageUploadButton').onclick=()=>{if(isBusy())return;pendingUpload=false;get('imageFile').click();};
get('designUploadImage').onclick=()=>{if(isBusy())return;pendingUpload=true;get('imageFile').click();};
get('imageFile').addEventListener('cancel',()=>{pendingUpload=false;});
document.addEventListener('wallprint:image',e=>{if(e.detail.file.wallDesignData||e.detail.file.signatureDesignData){pendingUpload=false;show('print');}else if(pendingUpload){pendingUpload=false;designState.source='image';show('design');designRender();}});
document.addEventListener('wallprint:update',summary);
const media=typeof root.matchMedia==='function'?root.matchMedia('(max-width: 900px)'):null;if(media){const update=()=>{get('designSettings').open=!media.matches;};update();media.addEventListener('change',update);}
try{active=localStorage.getItem('wallprint-workspace')==='print'?'print':'design';}catch{}show(active);summary();root.WallWorkflow={show,get active(){return active;}};
})(typeof window!=='undefined'?window:globalThis);
