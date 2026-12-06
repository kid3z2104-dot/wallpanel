"""Private native print engine. Deploy behind HTTPS with PRINT_ENGINE_TOKEN set."""
import io,json,os,secrets,asyncio
from fastapi import FastAPI,UploadFile,File,Form,Header,HTTPException
from fastapi.responses import Response
from PIL import Image,ImageCms
from reportlab.pdfgen import canvas
from reportlab.lib.utils import ImageReader
from pypdf import PdfReader,PdfWriter
from pypdf.generic import NameObject,NumberObject,DecodedStreamObject,RectangleObject

Image.MAX_IMAGE_PIXELS=150_000_000
app=FastAPI(docs_url=None,redoc_url=None)
gate=asyncio.Semaphore(1)

def render(data,icc_data,options):
 im=Image.open(io.BytesIO(data));im.load()
 if im.width*im.height>150_000_000:raise ValueError('Ảnh quá lớn.')
 # Browser-generated source PNGs are normalized to sRGB; no ambiguous source labeling.
 if im.mode=='RGBA':
  bg=Image.new('RGB',im.size,'white');bg.paste(im,mask=im.getchannel('A'));im=bg
 else:im=im.convert('RGB')
 srgb=ImageCms.ImageCmsProfile(ImageCms.createProfile('sRGB'))
 if options.get('colorMode')=='cmyk':
  if not icc_data:raise ValueError('Cần ICC CMYK của nhà in.')
  target=ImageCms.ImageCmsProfile(io.BytesIO(icc_data))
  if target.profile.xcolor_space.strip()!='CMYK':raise ValueError('Profile phải là CMYK.')
  im=ImageCms.profileToProfile(im,srgb,target,outputMode='CMYK',renderingIntent=0)
  profile=icc_data
 else:profile=srgb.tobytes()
 width=float(options['widthCm']);height=float(options['heightCm']);scale=int(options.get('scale',1))
 if not 0<width<=5000 or not 0<height<=5000 or scale not in [1,10]:raise ValueError('Kích thước/tỷ lệ không hợp lệ.')
 out=io.BytesIO();fmt=options.get('format','tiff')
 if fmt=='tiff':
  im.save(out,format='TIFF',compression='tiff_lzw',dpi=(im.width*2.54/width,im.height*2.54/height),icc_profile=profile)
  return out.getvalue(),'image/tiff'
 if fmt!='pdf':raise ValueError('Chỉ hỗ trợ PDF/TIFF.')
 pw=width/2.54*72/scale;ph=height/2.54*72/scale
 if max(pw,ph)>14400:raise ValueError('Chọn tỷ lệ 1:10 cho trang lớn hơn 200 inch.')
 doc=canvas.Canvas(out,pagesize=(pw,ph),pageCompression=1)
 doc.setTitle('Wallprint '+str(options.get('id','panel'))+' - scale 1:'+str(scale))
 doc.drawImage(ImageReader(im),0,0,width=pw,height=ph);doc.showPage();doc.save()
 reader=PdfReader(io.BytesIO(out.getvalue()));writer=PdfWriter();writer.add_page(reader.pages[0]);page=writer.pages[0]
 p=options.get('panel');k=72/2.54/scale
 if p:
  offx=(p.get('marginX',p.get('margin',0))+p.get('bleedX',p.get('bleed',0)))*k
  offy=(p.get('marginY',p.get('margin',0))+p.get('bleedY',p.get('bleed',0)))*k
  page.trimbox=RectangleObject([offx,ph-offy-p['coreH']*k,offx+p['coreW']*k,ph-offy])
  page.bleedbox=RectangleObject([p.get('marginX',p.get('margin',0))*k,(p.get('marginY',p.get('margin',0))+p.get('band',0))*k,pw-p.get('marginX',p.get('margin',0))*k,ph-p.get('marginY',p.get('margin',0))*k])
 icc_stream=DecodedStreamObject();icc_stream.set_data(profile);icc_stream[NameObject('/N')]=NumberObject(4 if im.mode=='CMYK' else 3)
 icc_ref=writer._add_object(icc_stream)
 from pypdf.generic import ArrayObject
 for obj in page['/Resources'].get('/XObject',{}).values():
  image=obj.get_object()
  if image.get('/Subtype')=='/Image':image[NameObject('/ColorSpace')]=ArrayObject([NameObject('/ICCBased'),icc_ref])
 writer.add_metadata({'/Creator':'Wallprint native print worker','/Subject':'Scale 1:'+str(scale)+'. Embedded ICC. Not PDF/X certified.'})
 final=io.BytesIO();writer.write(final);return final.getvalue(),'application/pdf'

@app.post('/render')
async def endpoint(image:UploadFile=File(...),icc:UploadFile|None=File(None),options:str=Form(...),authorization:str|None=Header(None)):
 token=os.environ.get('PRINT_ENGINE_TOKEN','')
 if not token or not secrets.compare_digest(authorization or '','Bearer '+token):raise HTTPException(401,'Unauthorized')
 data=await image.read(150*1024*1024+1)
 if len(data)>150*1024*1024:raise HTTPException(413,'Image exceeds 150 MB')
 profile=await icc.read(10*1024*1024+1) if icc else None
 if profile and len(profile)>10*1024*1024:raise HTTPException(413,'ICC exceeds 10 MB')
 try:
  opts=json.loads(options)
  async with gate:body,mime=await asyncio.to_thread(render,data,profile,opts)
  return Response(body,media_type=mime,headers={'Cache-Control':'no-store'})
 except Exception as e:raise HTTPException(422,str(e))

@app.get('/health')
def health():return {'status':'ok','formats':['pdf','tiff'],'iccConversion':True,'pdfXCertified':False}
