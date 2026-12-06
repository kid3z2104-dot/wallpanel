#!/usr/bin/env python3
"""DEKA full-height print exporter. Pixel geometry comes from the app manifest.

Production never resizes the master. NumPy/tifffile disk maps preserve RGB16.
LittleCMS2 is used for a real optional RGB16-to-CMYK16 transform.
"""
import argparse,ctypes,ctypes.util,hashlib,json,math,os,re,shutil,tempfile
from datetime import datetime,timezone
from fractions import Fraction
from pathlib import Path
import numpy as np
import tifffile
from PIL import Image,ImageDraw,ImageFont

def nearest(v):return math.floor(v+.5)
def sha_file(p):
    h=hashlib.sha256()
    with open(p,'rb') as f:
        for part in iter(lambda:f.read(1024*1024),b''):h.update(part)
    return h.hexdigest()
def sig(p):
    rows=[[v['id'],v['pxX'],v['pxY'],v['pxCoreW'],v['pxCoreH'],v['pxW'],v['pxH'],v['renderX'],v['renderY'],v['renderW'],v['renderH'],v.get('marginPxX',v['marginPx']),v.get('marginPxY',v['marginPx']),v.get('bandPx',0),v['trimOffsetPx']['x'],v['trimOffsetPx']['y']] for v in p['panels']]
    return json.dumps([p['geometryVersion'],f"{p['total']:.6f}",f"{p['height']:.6f}",p['widthPx'],p['heightPx'],rows],separators=(',',':'),ensure_ascii=False)
def output_fingerprint(job):
    s,p=job.get('settings',{}),job.get('print',{})
    signature=[job['planFingerprint'],job.get('sourcePreviewSha256') or None,p.get('colorMode') or 'srgb',p.get('iccSha256') or None,f"{s.get('focusX',50):.6f}",f"{s.get('focusY',50):.6f}",s.get('labelPlace') or 'none',f"{s.get('labelSize',3):.6f}",s.get('labelColor') or 'blend']
    return hashlib.sha256(json.dumps(signature,separators=(',',':'),ensure_ascii=False).encode()).hexdigest()
def validate(job):
    if job.get('schema')!='deka-native-v1':raise ValueError('Unsupported native job schema.')
    p=job['plan'];W,H=p['widthPx'],p['heightPx']
    if not (0 < p['height'] <= 200):raise ValueError('Finished wall height must be at most 200 cm (2 m).')
    if p.get('splitMode')!='vertical-strips' or not(0<W<=1000000 and 0<H<=100000):raise ValueError('Invalid global print raster.')
    if hashlib.sha256(sig(p).encode()).hexdigest()!=job['planFingerprint']:raise ValueError('Geometry fingerprint mismatch.')
    if job.get('outputFingerprint') and output_fingerprint(job)!=job['outputFingerprint']:raise ValueError('Output settings fingerprint mismatch.')
    if not 0<len(p['panels'])<=1200:raise ValueError('Invalid panel count.')
    cursor=0;ids=set()
    for v in p['panels']:
        if not re.fullmatch(r'[A-Za-z0-9_-]{1,80}',v['id']) or v['id'] in ids:raise ValueError('Invalid panel identifier.')
        ids.add(v['id'])
        keys=['pxX','pxY','pxCoreW','pxCoreH','pxW','pxH','renderX','renderY','renderW','renderH']
        if not all(isinstance(v[k],int) for k in keys):raise ValueError('Pixel coordinates must be integers.')
        mx,my=v.get('marginPxX',v['marginPx']),v.get('marginPxY',v['marginPx']);band=v.get('bandPx',0)
        if not all(isinstance(n,int) and n>=0 for n in [mx,my,band]):raise ValueError('Invalid margin or numbering band.')
        if min(v['pxCoreW'],v['renderW'],v['renderH'])<=0 or v['renderW']+2*mx!=v['pxW'] or v['renderH']+2*my+band!=v['pxH']:raise ValueError('Invalid render rectangle.')
        if v['trimOffsetPx']!={'x':mx+v['pxX']-v['renderX'],'y':my-v['renderY']}:raise ValueError('Trim/render coordinates disagree.')
        if v['row']!=1 or v['pxY']!=0 or v['pxCoreH']!=H or v.get('overlapBottom',0)!=0 or v['pxX']!=cursor:raise ValueError('Only contiguous full-height vertical strips are supported.')
        cursor+=v['pxCoreW']
        if min(v['pxW'],v['pxH'])<1 or v['pxW']*v['pxH']*8>3.5*1024**3:raise ValueError('Panel too large for classic TIFF. Use narrower vertical strips.')
        if v['trimOffsetPx']['x']<0 or v['trimOffsetPx']['y']<0 or v['trimOffsetPx']['x']+v['pxCoreW']>v['pxW'] or v['trimOffsetPx']['y']+H>v['pxH']:raise ValueError('Trim is outside file.')
    if cursor!=W:raise ValueError('Print strips do not cover the master exactly.')
    if len(p.get('seams',[]))!=len(p['panels'])-1:raise ValueError('Missing seam geometry.')
    for seam,a,b in zip(p['seams'],p['panels'],p['panels'][1:]):
        gx=b['pxX'];gw=max(0,min(a['pxImageX1'],b['pxImageX1'])-gx)
        expected={'x':gx,'y':0,'w':gw,'h':H}
        if seam['from']!=a['id'] or seam['to']!=b['id'] or seam['global']!=expected:raise ValueError('Seam is not the shared global overlap.')
        for v,key in [(a,'fromFile'),(b,'toFile')]:
            mx,my=v.get('marginPxX',v['marginPx']),v.get('marginPxY',v['marginPx'])
            if seam[key]!={'x':gx-v['renderX']+mx,'y':-v['renderY']+my}:raise ValueError('Seam file coordinates disagree.')
    return p
def source_array(path,work):
    head=path.open('rb').read(32)
    if head[:4] in [b'II*\0',b'MM\0*',b'II+\0',b'MM\0+']:
        with tifffile.TiffFile(path) as tf:
            page=tf.pages[0]
            if int(page.photometric)!=2:raise ValueError('Native source TIFF must be RGB/RGBA, with a valid embedded profile when not sRGB.')
            icc=page.tags.get(34675);profile=icc.value if icc else None
            a=page.asarray(out=str(work/'source.dat'))
    elif head[:8]==b'\x89PNG\r\n\x1a\n' and head[24]==16:
        import imagecodecs
        a=imagecodecs.imread(path)
        with Image.open(path) as im:profile=im.info.get('icc_profile')
    else:
        Image.MAX_IMAGE_PIXELS=1000000000
        with Image.open(path) as im:
            if im.mode not in ['RGB','RGBA']:raise ValueError('Use a RGB/RGBA master; do not relabel CMYK or grayscale as RGB.')
            profile=im.info.get('icc_profile');a=np.asarray(im).copy()
    if a.ndim!=3 or a.shape[2] not in [3,4] or a.dtype.kind!='u' or a.dtype.itemsize not in [1,2]:raise ValueError('Only RGB/RGBA uint8/uint16 sources are supported.')
    return a,profile
class ColorTransform:
    def __init__(self,source_profile,target_profile,output_channels):
        name=ctypes.util.find_library('lcms2') or os.environ.get('LCMS2_LIBRARY')
        if not name:raise ValueError('LittleCMS2 is required for color conversion. On macOS: brew install little-cms2; or export sRGB with a source sRGB profile.')
        self.lib=ctypes.CDLL(name);l=self.lib
        l.cmsOpenProfileFromMem.argtypes=[ctypes.c_void_p,ctypes.c_uint32];l.cmsOpenProfileFromMem.restype=ctypes.c_void_p
        l.cmsCreateTransform.argtypes=[ctypes.c_void_p,ctypes.c_uint32,ctypes.c_void_p,ctypes.c_uint32,ctypes.c_uint32,ctypes.c_uint32];l.cmsCreateTransform.restype=ctypes.c_void_p
        l.cmsDoTransform.argtypes=[ctypes.c_void_p,ctypes.c_void_p,ctypes.c_void_p,ctypes.c_uint32]
        l.cmsDeleteTransform.argtypes=[ctypes.c_void_p];l.cmsCloseProfile.argtypes=[ctypes.c_void_p]
        self.sbuf=ctypes.create_string_buffer(source_profile);self.tbuf=ctypes.create_string_buffer(target_profile)
        self.sp=l.cmsOpenProfileFromMem(self.sbuf,len(source_profile));self.tp=l.cmsOpenProfileFromMem(self.tbuf,len(target_profile))
        if not self.sp or not self.tp:raise ValueError('ICC profile could not be read by LittleCMS2.')
        self.channels=output_channels
        self.transform=l.cmsCreateTransform(self.sp,(4<<16)|(3<<3)|2,self.tp,((6 if output_channels==4 else 4)<<16)|(output_channels<<3)|2,0,0)
        if not self.transform:raise ValueError('ICC transform could not be created.')
    def apply(self,a):
        src=np.ascontiguousarray(a,dtype=np.uint16);out=np.empty((*src.shape[:2],self.channels),dtype=np.uint16)
        self.lib.cmsDoTransform(self.transform,src.ctypes.data,out.ctypes.data,src.shape[0]*src.shape[1]);return out
    def close(self):
        self.lib.cmsDeleteTransform(self.transform);self.lib.cmsCloseProfile(self.sp);self.lib.cmsCloseProfile(self.tp)
def normalized_rgb(a,profile,srgb,work):
    if a.dtype.itemsize==2 and a.shape[2]==3 and (not profile or profile==srgb):return a
    H,W=a.shape[:2];out=np.memmap(work/'rgb-master.dat',dtype=np.uint16,mode='w+',shape=(H,W,3))
    transform=ColorTransform(profile,srgb,3) if profile and profile!=srgb else None
    for y in range(0,H,64):
        block=np.asarray(a[y:y+64]);b=block.astype(np.uint16)*(257 if block.dtype.itemsize==1 else 1)
        rgb=b[:,:,:3]
        if b.shape[2]==4:
            alpha=b[:,:,3:4].astype(np.uint64);rgb=((rgb.astype(np.uint64)*alpha+65535*(65535-alpha)+32767)//65535).astype(np.uint16)
        if transform:rgb=transform.apply(rgb)
        out[y:y+len(rgb)]=rgb
    if transform:transform.close()
    out.flush();return out
def review_plan(p,s,W,H):
    q=json.loads(json.dumps(p));oldW=p['widthPx'];dx,dy=W/p['total'],H/p['height'];q.update(widthPx=W,heightPx=H,ppiX=dx*2.54,ppiY=dy*2.54,pixelsPerCmX=dx,pixelsPerCmY=dy)
    bx,by,mx,my=[nearest(v) for v in [s['bleed']*dx,s['bleed']*dy,s['margin']*dx,s['margin']*dy]]
    over=nearest(s['overlap']*dx);band=nearest((s['labelSize']+1)*dy) if s['labelPlace']=='band' else 0
    for v,old in zip(q['panels'],p['panels']):
        x0=nearest(old['pxX']/oldW*W);x1=nearest(old['pxCoreX1']/oldW*W);end=min(W,x1+over)
        rw=end-x0+2*bx;rh=H+2*by
        v.update(pxX=x0,pxY=0,pxCoreX1=x1,pxCoreY1=H,pxCoreW=x1-x0,pxCoreH=H,pxW=rw+2*mx,pxH=rh+2*my+band,renderX=x0-bx,renderY=-by,renderW=rw,renderH=rh,marginPx=mx,marginPxX=mx,marginPxY=my,bandPx=band,trimOffsetPx={'x':mx+bx,'y':my+by})
    q['seams']=[]
    for a,b in zip(q['panels'],q['panels'][1:]):
        w=min(over,W-b['pxX']);gx=b['pxX']
        q['seams'].append({'from':a['id'],'to':b['id'],'global':{'x':gx,'y':0,'w':w,'h':H},'fromFile':{'x':gx-a['renderX']+mx,'y':by+my},'toFile':{'x':bx+mx,'y':by+my}})
    return q
def number_label(out,v,s,dx,dy):
    if s['labelPlace']=='none':return
    font=ImageFont.load_default(size=100);box=font.getbbox(v['id']);mask=Image.new('L',(box[2]-box[0]+2,box[3]-box[1]+2));ImageDraw.Draw(mask).text((1-box[0],1-box[1]),v['id'],font=font,fill=255)
    mask=mask.crop(mask.getbbox());height=max(1,nearest(s['labelSize']*dy));mask=mask.resize((max(1,nearest(mask.width*height/mask.height)),height),Image.Resampling.LANCZOS)
    padX,padY=nearest(.5*dx),nearest(.5*dy);mx,my=v.get('marginPxX',v['marginPx']),v.get('marginPxY',v['marginPx'])
    x=mx+padX;y=my+v['renderH']+padY if s['labelPlace']=='band' else max(padY,my+v['renderH']-padY-height)
    if x+mask.width>v['pxW'] or y+height>v['pxH']:raise ValueError('Numbering does not fit '+v['id']+'. Reduce ink height or use diagram-only numbering.')
    sample=(out[min(y,v['pxH']-1),min(x,v['pxW']-1)]//257).astype(np.int32);delta=-24 if sample@[.299,.587,.114]>128 else 24
    color=np.array([33,60,49] if s['labelColor']=='dark' else np.clip(sample+delta,0,255),dtype=np.uint32)*257
    alpha=np.array(mask,dtype=np.uint32)[:,:,None];dest=out[y:y+height,x:x+mask.width].astype(np.uint32)
    out[y:y+height,x:x+mask.width]=((dest*(255-alpha)+color*alpha+127)//255).astype(np.uint16)
def output_panel(rgb,v,s,p,work):
    out=np.memmap(work/'panel-rgb.dat',dtype=np.uint16,mode='w+',shape=(v['pxH'],v['pxW'],3));out[:]=65535
    mx,my=v.get('marginPxX',v['marginPx']),v.get('marginPxY',v['marginPx']);rh=v['renderH']+v.get('bandPx',0);xs=np.clip(v['renderX']+np.arange(v['renderW']),0,p['widthPx']-1)
    for y in range(0,rh,64):
        ys=np.clip(v['renderY']+np.arange(y,min(y+64,rh)),0,p['heightPx']-1)
        out[my+y:my+y+len(ys),mx:mx+v['renderW']]=rgb[ys[:,None],xs[None,:],:]
    number_label(out,v,s,p['widthPx']/p['total'],p['heightPx']/p['height']);out.flush();return out
def read_rect(path,x,y,w,h):
    with tifffile.TiffFile(path) as tf:
        a=tf.pages[0].asarray(out='memmap');return np.array(a[y:y+h,x:x+w],copy=True)
def main():
    a=argparse.ArgumentParser(description=__doc__);a.add_argument('--job',required=True,type=Path);a.add_argument('--master',required=True,type=Path);a.add_argument('--out',required=True,type=Path);a.add_argument('--review',action='store_true');a.add_argument('--icc',type=Path);args=a.parse_args()
    job=json.loads(args.job.read_text());p=validate(job);s=job['settings'];args.out.mkdir(parents=True,exist_ok=True)
    if (args.out/'qc-report.json').exists():raise ValueError('Output folder already has a report. Use a new version folder.')
    srgb=(args.job.parent/'sRGB.icc').read_bytes()
    if len(srgb)<128 or srgb[16:20]!=b'RGB ':raise ValueError('Bundle needs a real sRGB ICC.')
    mode=job.get('print',{}).get('colorMode','srgb');target=srgb
    if mode=='cmyk':
        if not args.icc:raise ValueError('CMYK requires --icc with the printer profile.')
        target=args.icc.read_bytes()
        if len(target)<128 or target[16:20]!=b'CMYK':raise ValueError('Printer ICC must be a CMYK profile.')
    if job.get('print',{}).get('iccSha256') and hashlib.sha256(target).hexdigest()!=job['print']['iccSha256']:raise ValueError('ICC content changed from the approved print job.')
    Image.MAX_IMAGE_PIXELS=1000000000
    with Image.open(args.master) as probe:
        if not args.review and probe.size!=(p['widthPx'],p['heightPx']):raise ValueError(f'Master is {probe.width}x{probe.height}; production requires {p["widthPx"]}x{p["heightPx"]}. Upscale/stitch first. No automatic resizing is performed.')
    estimate=p['widthPx']*p['heightPx']*12+sum(v['pxW']*v['pxH']*8 for v in p['panels'])
    if not args.review and shutil.disk_usage(args.out).free<estimate:raise ValueError(f'Need about {estimate/1024**3:.1f} GiB free for native scratch/output files.')
    with tempfile.TemporaryDirectory(prefix='deka-native-',dir=args.out) as td:
        work=Path(td);source,profile=source_array(args.master,work);H,W=source.shape[:2];source_bits=source.dtype.itemsize*8
        if not args.review and (W,H)!=(p['widthPx'],p['heightPx']):raise ValueError(f'Master is {W}x{H}; production requires {p["widthPx"]}x{p["heightPx"]}. Upscale/stitch first. No automatic resizing is performed.')
        if args.review:
            # Accept only the aspect uncertainty caused by rounding each dimension to a pixel.
            ratio=p['total']/p['height']
            if not ((W-.5)/(H+.5) <= ratio <= (W+.5)/(H-.5)):raise ValueError('Review master must already match the wall ratio; crop the master first.')
            p=review_plan(p,s,W,H)
        rgb=normalized_rgb(source,profile,srgb,work);del source
        report={'schema':'deka-native-qc-v1','status':'review_only' if args.review else 'technical_pass','reviewOnly':args.review,'planFingerprint':job['planFingerprint'],'outputFingerprint':job.get('outputFingerprint'),'outputIccSha256':hashlib.sha256(target).hexdigest(),'colorMode':mode,'sourcePreviewSha256':job.get('sourcePreviewSha256'),'masterSha256':sha_file(args.master),'masterPixels':[W,H],'sourceBitsPerChannel':source_bits,'outputBitsPerChannel':16,'assumedSourceSrgb':not bool(profile),'allChecksPassed':False,'files':[],'seams':[],'note':'Local native report, not a server signature. Human material/camera/print-proof approval is separate.'}
        paths={}
        for i,v in enumerate(p['panels']):
            stem=('REVIEW_ONLY_' if args.review else '')+f'P{i+1:02d}_'+v['id'];file=args.out/(stem+'.tif')
            if file.exists():raise ValueError('Output already exists: '+str(file))
            pixels=output_panel(rgb,v,s,p,work);ct=None
            if mode=='cmyk':
                ct=ColorTransform(srgb,target,4);out=np.memmap(work/'panel-cmyk.dat',dtype=np.uint16,mode='w+',shape=(v['pxH'],v['pxW'],4))
                for y in range(0,v['pxH'],64):out[y:y+64]=ct.apply(pixels[y:y+64])
                ct.close();pixels=out
            res=((Fraction(p['widthPx'])*Fraction(254,100)/Fraction(str(p['total']))).limit_denominator(1000000),(Fraction(p['heightPx'])*Fraction(254,100)/Fraction(str(p['height']))).limit_denominator(1000000))
            tmp=file.with_suffix('.partial.tif');tifffile.imwrite(tmp,pixels,photometric='separated' if mode=='cmyk' else 'rgb',compression='deflate',rowsperstrip=64,iccprofile=target,resolution=((res[0].numerator,res[0].denominator),(res[1].numerator,res[1].denominator)),resolutionunit='INCH',metadata=None,description=json.dumps({'panel':v['id'],'reviewOnly':args.review,'planFingerprint':job['planFingerprint']}),bigtiff=False)
            with tifffile.TiffFile(tmp) as tf:
                pg=tf.pages[0];assert (pg.imagewidth,pg.imagelength)==(v['pxW'],v['pxH']) and pg.bitspersample==16 and pg.tags[34675].value==target
                decoded=pg.asarray(out=str(work/'verify.dat'))
                for yy in range(0,v['pxH'],64):
                    if not np.array_equal(decoded[yy:yy+64],pixels[yy:yy+64]):raise ValueError('TIFF read-back pixels differ from the rendered panel.')
                del decoded
            tmp.rename(file);paths[v['id']]=file;report['files'].append({'id':v['id'],'name':file.name,'pixels':[v['pxW'],v['pxH']],'sha256':sha_file(file),'decoded':True,'bytes':file.stat().st_size});del pixels
            print('Wrote',file.name,flush=True)
        for seam in p['seams']:
            g=seam['global'];af=seam['fromFile'];bf=seam['toFile']
            if g['w']:
                aa=read_rect(paths[seam['from']],af['x'],af['y'],g['w'],g['h']);bb=read_rect(paths[seam['to']],bf['x'],bf['y'],g['w'],g['h']);equal=np.array_equal(aa,bb);del aa,bb
            else:equal=True
            report['seams'].append({'from':seam['from'],'to':seam['to'],'pixels':[g['w'],g['h']],'equal':bool(equal)})
        report['allChecksPassed']=all(v['equal'] for v in report['seams']);report['completedAt']=datetime.now(timezone.utc).isoformat()
        if not report['allChecksPassed']:report['status']='failed_seam_qc'
        (args.out/'qc-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2));print('Report:',args.out/'qc-report.json',flush=True)
        if not report['allChecksPassed']:raise ValueError('Exported overlap pixels do not match. Do not send these files to print.')
if __name__=='__main__':main()
