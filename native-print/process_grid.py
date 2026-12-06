#!/usr/bin/env python3
"""Prepare AI inputs / merge returned tiles on DEKA's canonical grid. No API calls.

The merge uses disk-backed arrays, validates every returned tile's exact size,
normalizes shared context and downsamples globally once. A final TIFF16 container
does not recover precision absent from an 8-bit AI result.
"""
import argparse, hashlib, json, math, tempfile, subprocess, sys, shutil, io
from contextlib import ExitStack
from pathlib import Path
import numpy as np
import tifffile
import imagecodecs
from PIL import Image,ImageCms

def sha(path):
    h=hashlib.sha256()
    with open(path,'rb') as f:
        for b in iter(lambda:f.read(1024*1024),b''):h.update(b)
    return h.hexdigest()

def nearest(v):return math.floor(v+.5)
def validate(p):
    if p.get('schema')!='deka-grid-v1':raise ValueError('Unsupported grid schema.')
    def pair(name):
        v=p.get(name)
        if not isinstance(v,list) or len(v)!=2 or not all(type(n) is int and 0<n<=100000 for n in v):raise ValueError('Invalid '+name)
        return v
    iw,ih=pair('sourcePixels');W,H=pair('normalizedSourcePixels');tw,th=pair('targetPixels');OW,OH=pair('intermediatePixels')
    c,r,k,ctx=(p.get(n) for n in ['columns','rows','scale','context'])
    if type(c) is not int or type(r) is not int or not(1<=c<=32 and 1<=r<=32 and c*r<=64 and c<=W and r<=H) or k not in [2,4,8,16] or type(ctx) is not int or not 0<=ctx<=1024:raise ValueError('Invalid grid controls.')
    ratio=tw/th;cw=ih*ratio if iw/ih>ratio else iw;ch=ih if iw/ih>ratio else iw/ratio
    crop=p.get('sourceCrop',[])
    if len(crop)!=4 or not all(isinstance(v,(int,float)) and math.isfinite(v) for v in crop) or crop[0]<0 or crop[1]<0 or abs(crop[2]-cw)>.001 or abs(crop[3]-ch)>.001 or crop[0]+cw>iw+.001 or crop[1]+ch>ih+.001:raise ValueError('Invalid source crop.')
    if [W,H]!=[nearest(cw),nearest(ch)] or [OW,OH]!=[W*k,H*k] or tw>OW or th>OH:raise ValueError('Inconsistent grid resolution.')
    xs=[nearest(W*i/c) for i in range(c+1)];ys=[nearest(H*i/r) for i in range(r+1)];expected=[]
    for y in range(r):
        for x in range(c):
            a,b=max(0,xs[x]-ctx),max(0,ys[y]-ctx);ex,ey=min(W,xs[x+1]+ctx),min(H,ys[y+1]+ctx)
            expected.append({'id':f'AI-{y+1:02}-{x+1:02}','row':y,'col':x,'core':[xs[x],ys[y],xs[x+1]-xs[x],ys[y+1]-ys[y]],'input':[a,b,ex-a,ey-b],'output':[a*k,b*k,(ex-a)*k,(ey-b)*k]})
    if p.get('tiles')!=expected:raise ValueError('Tile coordinates do not match the canonical grid.')
    cm=p.get('physicalCm')
    if not isinstance(cm,list) or len(cm)!=2 or not all(isinstance(n,(int,float)) and math.isfinite(n) and n>0 for n in cm):raise ValueError('Physical dimensions are required for TIFF metadata.')
    if OW*OH>1200_000_000 or tw*th*6>3_950_000_000:raise ValueError('Classic TIFF / scratch limit exceeded. Use a supported smaller master; never introduce horizontal print cuts.')
    return p

def prepare(p,source,out,working_icc=None):
    validate(p)
    if p.get('sourceSha256') and sha(source)!=p['sourceSha256']:raise ValueError('Source SHA256 mismatch.')
    out.mkdir(parents=True,exist_ok=False)
    with Image.open(source) as im:
        if list(im.size)!=p['sourcePixels']:raise ValueError('Source dimensions changed.')
        if im.width*im.height>100_000_000:raise ValueError('Prepare source exceeds 100 MP; provide a smaller processing reference.')
        x,y,w,h=p['sourceCrop'];W,H=p['normalizedSourcePixels'];source_icc=im.info.get('icc_profile')
        profile=working_icc.read_bytes() if working_icc and working_icc.is_file() else ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB')).tobytes()
        if len(profile)<128 or profile[16:20]!=b'RGB ':raise ValueError('Prepare needs an RGB working ICC.')
        if source_icc:rgb=ImageCms.profileToProfile(im,ImageCms.ImageCmsProfile(io.BytesIO(source_icc)),ImageCms.ImageCmsProfile(io.BytesIO(profile)),outputMode='RGB')
        elif im.mode=='CMYK':raise ValueError('Untagged CMYK source needs its real input ICC before preparation.')
        else:rgb=im.convert('RGB')
        if 'A' in im.getbands():
            backdrop=Image.new('RGB',im.size,'white');backdrop.paste(rgb,mask=im.getchannel('A'));rgb=backdrop
        # API working inputs are explicitly color-managed RGB8. Keep the untouched original separate.
        normalized=rgb.resize((W,H),Image.Resampling.LANCZOS,box=(x,y,x+w,y+h))
        files=[]
        for t in p['tiles']:
            a,b,tw,th=t['input'];file=out/(t['id']+'.png');normalized.crop((a,b,a+tw,b+th)).save(file,icc_profile=profile)
            files.append({'id':t['id'],'file':file.name,'sha256':sha(file),'inputPixels':[tw,th]})
    (out/'inputs.json').write_text(json.dumps({'schema':'deka-grid-inputs-v1','workingBitDepth':8,'workingIccSha256':hashlib.sha256(profile).hexdigest(),'sourceIccPresent':bool(source_icc),'assumedSourceSrgb':not bool(source_icc),'alphaBackdrop':'white','sourceSha256':sha(source),'files':files},indent=2))

def read_rgb(path):
    if path.suffix.lower() in ['.tif','.tiff']:
        data=tifffile.imread(path)
    elif path.suffix.lower()=='.png':data=imagecodecs.png_decode(path.read_bytes())
    else:
        with Image.open(path) as im:data=np.asarray(im.convert('RGB'))
    if data.dtype not in [np.uint8,np.uint16] or data.ndim!=3 or data.shape[2] not in [3,4]:raise ValueError('Expected RGB/RGBA uint8/uint16 tile: '+path.name)
    if data.shape[2]==4 and not np.all(data[:,:,3]==np.iinfo(data.dtype).max):raise ValueError('Transparent AI tile must be intentionally flattened first: '+path.name)
    return data[:,:,:3]

def index_results(p,tiles_dir,path,plan_hash):
    validate(p)
    if path.exists():raise ValueError('Do not overwrite an existing checksum manifest; use a new path after reviewing the changed inputs.')
    files=[]
    for t in p['tiles']:
        matches=[tiles_dir/(t['id']+ext) for ext in ['.png','.tif','.tiff','.jpg','.jpeg','.webp'] if (tiles_dir/(t['id']+ext)).is_file()]
        if len(matches)!=1:raise ValueError('Expected exactly one file for '+t['id'])
        with Image.open(matches[0]) as im:
            if list(im.size)!=t['output'][2:]:raise ValueError('Wrong tile dimensions: '+t['id'])
        files.append({'id':t['id'],'file':matches[0].name,'sha256':sha(matches[0])})
    path.parent.mkdir(parents=True,exist_ok=True)
    path.write_text(json.dumps({'schema':'deka-grid-results-v1','gridPlanSha256':plan_hash,'complete':True,'provenance':'operator-indexed; provider origin not independently verified','files':files},indent=2))

def weights(pos,start,length,core,core_length,total):
    v=np.ones_like(pos,dtype=np.float64)
    if start>0 and core>start:v=np.minimum(v,(pos-start+.5)/(2*(core-start)))
    if start+length<total and start+length>core+core_length:v=np.minimum(v,(start+length-pos-.5)/(2*(start+length-core-core_length)))
    return np.clip(v,0,1)

def lanczos_axis(source_size,target_size):
    scale=source_size/target_size;radius=3*max(1,scale);center=(np.arange(target_size)+.5)*scale-.5
    indices=np.floor(center-radius).astype(int)[:,None]+np.arange(math.ceil(radius*2)+2)[None,:]
    distance=(center[:,None]-indices)/max(1,scale);values=np.sinc(distance)*np.sinc(distance/3);values[np.abs(distance)>=3]=0;values/=values.sum(axis=1)[:,None]
    return np.clip(indices,0,source_size-1),values

def resample_master(master,target):
    OH,OW=master.shape[:2];TH,TW=target.shape[:2]
    if (OH,OW)==(TH,TW):
        for y in range(0,TH,64):target[y:y+64]=master[y:y+64]
        return
    xi,xw=lanczos_axis(OW,TW);yi,yw=lanczos_axis(OH,TH)
    for y in range(0,TH,32):
        end=min(y+32,TH);rows=yi[y:end];lo,hi=int(rows.min()),int(rows.max())+1;source_rows=np.arange(lo,hi);horizontal=np.zeros((hi-lo,TW,3),dtype=np.float64)
        for tap in range(xi.shape[1]):horizontal+=master[source_rows[:,None],xi[None,:,tap]].astype(np.float64)*xw[None,:,tap,None]
        rendered=np.zeros((end-y,TW,3),dtype=np.float64)
        for tap in range(yi.shape[1]):rendered+=horizontal[rows[:,tap]-lo]*yw[y:end,tap,None,None]
        target[y:end]=np.floor(rendered+.5).clip(0,65535).astype(np.uint16)

def merge(p,tiles_dir,out,icc,plan_hash):
    validate(p)
    if out.exists():raise ValueError('Use a NEW output folder for each revision.')
    manifest_path=tiles_dir/'results-manifest.json'
    if not manifest_path.is_file():raise ValueError('Missing results-manifest.json. Use the app result bundle, or explicitly index external results before merging.')
    expected=json.loads(manifest_path.read_text())
    if expected.get('schema')!='deka-grid-results-v1' or expected.get('gridPlanSha256')!=plan_hash or expected.get('complete') is not True:raise ValueError('Result manifest does not match this grid plan or is incomplete.')
    entries=expected.get('files',[])
    if len(entries)!=len(p['tiles']) or len({v.get('id') for v in entries})!=len(entries):raise ValueError('Invalid result manifest file count.')
    expected_by_id={v.get('id'):v for v in entries}
    profile=icc.read_bytes()
    if len(profile)<128 or profile[36:40]!=b'acsp' or profile[16:20]!=b'RGB ':raise ValueError('An RGB ICC profile is required.')
    out.mkdir(parents=True);OW,OH=p['intermediatePixels'];TW,TH=p['targetPixels'];records=[];diff_sum=0.;diff_count=0;max_diff=0.
    try:
        required=(sum(t['output'][2]*t['output'][3] for t in p['tiles'])+OW*OH+TW*TH)*6
        if shutil.disk_usage(out).free<required+256*1024*1024:raise ValueError(f'Insufficient scratch space: need about {required/1024**3:.1f} GiB plus working margin.')
        with tempfile.TemporaryDirectory(prefix='deka-grid-',dir=out) as td, ExitStack() as handles:
            td=Path(td);maps=[]
            for t in p['tiles']:
                matches=[tiles_dir/(t['id']+ext) for ext in ['.png','.tif','.tiff','.jpg','.jpeg','.webp'] if (tiles_dir/(t['id']+ext)).is_file()]
                if len(matches)!=1:raise ValueError('Expected exactly one result file named '+t['id']+' with a supported extension.')
                file=matches[0];record=expected_by_id.get(t['id'])
                if not record or record.get('file')!=file.name or record.get('sha256')!=sha(file):raise ValueError('Tile SHA256 mismatch: '+t['id'])
                with Image.open(file) as header:
                    embedded=header.info.get('icc_profile')
                    if embedded and embedded!=profile:raise ValueError('Tile ICC differs from the merge working profile: '+file.name)
                data=read_rgb(file);x,y,w,h=t['output']
                if list(data.shape[:2])!=[h,w]:raise ValueError(t['id']+': provider returned wrong dimensions; no stretching allowed.')
                depth=int(data.dtype.itemsize*8);m=np.lib.format.open_memmap(td/(t['id']+'.npy'),mode='w+',dtype=np.uint16,shape=(h,w,3));handles.callback(m._mmap.close)
                for row in range(0,h,256):m[row:row+256]=data[row:row+256] if depth==16 else data[row:row+256].astype(np.uint16)*257
                m.flush();del data
                maps.append((t,m));records.append({'id':t['id'],'sha256':sha(file),'pixels':[w,h],'inputBitDepth':depth})
            master=np.lib.format.open_memmap(td/'merged.npy',mode='w+',dtype=np.uint16,shape=(OH,OW,3));handles.callback(master._mmap.close)
            for y in range(0,OH,64):
                n=min(64,OH-y);acc=np.zeros((n,OW,3),dtype=np.float64);total=np.zeros((n,OW),dtype=np.float64)
                for t,m in maps:
                    x0,y0,w,h=t['output'];lo,hi=max(y,y0),min(y+n,y0+h)
                    if hi<=lo:continue
                    k=p['scale'];cx,cy,cw,ch=[v*k for v in t['core']];wx=weights(np.arange(x0,x0+w),x0,w,cx,cw,OW);wy=weights(np.arange(lo,hi),y0,h,cy,ch,OH);weight=wy[:,None]*wx[None,:];values=m[lo-y0:hi-y0]
                    prior=total[lo-y:hi-y,x0:x0+w];previous=acc[lo-y:hi-y,x0:x0+w];seen=prior>0
                    if np.any(seen):
                        d=np.abs(previous[seen]/prior[seen,None]-values[seen])/257.;diff_sum+=float(d.sum());diff_count+=d.size;max_diff=max(max_diff,float(d.max()))
                    acc[lo-y:hi-y,x0:x0+w]+=values*weight[:,:,None];total[lo-y:hi-y,x0:x0+w]+=weight
                if np.any(total<=0):raise ValueError('Processing grid contains uncovered pixels.')
                master[y:y+n]=np.floor(acc/total[:,:,None]+.5).clip(0,65535).astype(np.uint16)
            master.flush();path=out/'MASTER_MERGED_RGB16.tif';cm=p['physicalCm'];resolution=(TW*2.54/cm[0],TH*2.54/cm[1]);target=tifffile.memmap(path,shape=(TH,TW,3),dtype=np.uint16,photometric='rgb',metadata=None,resolution=resolution,resolutionunit='INCH',extratags=[(34675,'B',len(profile),profile,False)]);handles.callback(target._mmap.close)
            # Separable antialiasing in bounded row blocks, one global phase for all print panels.
            resample_master(master,target)
            target.flush();del target
            checked=tifffile.memmap(path);handles.callback(checked._mmap.close);assert checked.shape==(TH,TW,3) and checked.dtype==np.uint16
            # Read every row block back; include its decoded pixels in an independent digest.
            decoded=hashlib.sha256()
            for y in range(0,TH,128):decoded.update(checked[y:y+128].tobytes())
            del checked;maps.clear();del master
        report={'schema':'deka-grid-qc-v1','status':'merged_needs_visual_review','master':path.name,'masterSha256':sha(path),'decodedPixelSha256':decoded.hexdigest(),'masterPixels':[TW,TH],'sourceSha256':p.get('sourceSha256'),'gridPlanSha256':plan_hash,'resultsManifestSha256':sha(manifest_path),'resultProvenance':expected.get('provenance'),'tileFiles':records,'rawAiOverlap':{'meanAbsoluteDifference8bit':diff_sum/diff_count if diff_count else 0,'maxDifference8bit':max_diff,'samples':diff_count},'coverageComplete':True,'globalDownsampleOnly':True,'resampleKernel':'Lanczos3 antialias, shared global sampling phase','outputBitDepth':16,'originalTonalPrecisionRecovered':False,'appearanceApproved':False,'note':'Checksums are local integrity records, not a signed provider attestation. Pixel merging does not certify geometric/material continuity. Inspect all AI seams at 100%, then run export_native.py for full-height print panels/bleed/read-back QC.'}
        (out/'grid-qc.json').write_text(json.dumps(report,indent=2));print(json.dumps({'master':str(path),'report':str(out/'grid-qc.json')}))
    except Exception:
        (out/'INCOMPLETE.txt').write_text('Merge failed. Do not use files in this folder as final print output. Use a new folder after correcting the problem.');raise

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('action',choices=['prepare','index','merge','finalize']);parser.add_argument('--plan',required=True,type=Path);parser.add_argument('--source',type=Path);parser.add_argument('--tiles',type=Path);parser.add_argument('--icc',type=Path);parser.add_argument('--job',type=Path);parser.add_argument('--printer-icc',type=Path);parser.add_argument('--out',required=True,type=Path);args=parser.parse_args();p=json.loads(args.plan.read_text());plan_hash=sha(args.plan)
    if args.action=='prepare':
        if not args.source:parser.error('--source required')
        prepare(p,args.source,args.out,args.icc or args.plan.parent/'sRGB.icc')
    elif args.action=='index':
        if not args.tiles:parser.error('--tiles required')
        index_results(p,args.tiles,args.out,plan_hash)
    else:
        if not args.tiles or not args.icc:parser.error('--tiles and --icc required')
        if args.action=='finalize':
            if not args.job:parser.error('--job required for finalize')
            from export_native import validate as validate_job
            job=json.loads(args.job.read_text());validate_job(job);validate(p)
            if [job['plan']['widthPx'],job['plan']['heightPx']]!=p['targetPixels'] or job.get('sourcePreviewSha256')!=p.get('sourceSha256'):raise ValueError('Grid and print job do not refer to the same source/target.')
            if job.get('print',{}).get('colorMode')=='cmyk' and not args.printer_icc:raise ValueError('The printer CMYK ICC is required.')
            args.out.mkdir(parents=True,exist_ok=False)
            try:
                merge(p,args.tiles,args.out/'master',args.icc,plan_hash)
                command=[sys.executable,str(Path(__file__).with_name('export_native.py')),'--job',str(args.job),'--master',str(args.out/'master/MASTER_MERGED_RGB16.tif'),'--out',str(args.out/'print')]
                if args.printer_icc:command+=['--icc',str(args.printer_icc)]
                subprocess.run(command,check=True)
            except Exception:
                (args.out/'INCOMPLETE.txt').write_text('Finalization failed. Do not use this folder as a completed print delivery.');raise
        else:merge(p,args.tiles,args.out,args.icc,plan_hash)

if __name__=='__main__':main()
