from test_paths import output
import io,importlib.util,zlib
from PIL import Image
from pypdf import PdfReader

im=Image.open(output('print-test.tif'));im.load()
assert im.size==(128,96) and im.mode=='RGB'
assert im.getpixel((100,80))==(100,80,127)
assert im.info['icc_profile'][36:40]==b'acsp'
assert abs(im.width/im.info['dpi'][0]*2.54-32)<1e-5
assert abs(im.height/im.info['dpi'][1]*2.54-24)<1e-5
single=Image.open(output('print-one-strip.tif'));single.load();assert single.getpixel((7,7))==(7,7,127)
for name,scale in [('print-test.pdf',1),('print-test-scale10.pdf',10)]:
 p=PdfReader(output(name)).pages[0]
 assert abs(float(p.mediabox.width)/72*2.54*scale-32)<1e-5
 assert abs(float(p.mediabox.height)/72*2.54*scale-24)<1e-5
 assert abs(float(p.trimbox.width)/72*2.54*scale-28)<1e-5
 assert abs(float(p.trimbox.height)/72*2.54*scale-18)<1e-5
 image=p['/Resources']['/XObject']['/Im0'].get_object()
 raw=image.get_data();i=(80*128+100)*3;assert raw[i:i+3]==bytes([100,80,127])
 assert image['/ColorSpace'][0]=='/ICCBased'
 assert image['/ColorSpace'][1].get_object().get_data()[36:40]==b'acsp'
 assert 'PDF/X' not in (p.get('/Metadata') or {})

spec=importlib.util.spec_from_file_location('engine','print-worker/server.py');engine=importlib.util.module_from_spec(spec);spec.loader.exec_module(engine)
source=io.BytesIO();im.save(source,'PNG')
for fmt in ['pdf','tiff']:
 data,mime=engine.render(source.getvalue(),None,{'widthCm':32,'heightCm':24,'format':fmt,'colorMode':'srgb'})
 if fmt=='pdf':assert abs(float(PdfReader(io.BytesIO(data)).pages[0].mediabox.width)/72*2.54-32)<1e-5
 else:
  result=Image.open(io.BytesIO(data));result.load();assert result.info['icc_profile'][36:40]==b'acsp'
try:engine.render(source.getvalue(),im.info['icc_profile'],{'widthCm':32,'heightCm':24,'format':'tiff','colorMode':'cmyk'})
except ValueError as e:assert 'CMYK' in str(e)
else:raise AssertionError('RGB ICC must not be accepted for CMYK conversion')
print('PASS: read-back TIFF/PDF pixel data, dimensions, page boxes, ICC and native engine')
