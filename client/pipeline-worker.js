'use strict';
importScripts('/pipeline-core.js');
self.onmessage=event=>{try{const {plan,tiles}=event.data,images=new Map(tiles.map(t=>[t.id,{width:t.width,height:t.height,data:new Uint8ClampedArray(t.buffer)}])),merged=WallPipeline.merge(plan,images);self.postMessage({ok:true,width:merged.width,height:merged.height,buffer:merged.data.buffer,quality:merged.quality,sourceTileCount:merged.sourceTileCount},[merged.data.buffer]);}catch(error){self.postMessage({ok:false,error:error.message||'Không ghép được grid.'});}};
