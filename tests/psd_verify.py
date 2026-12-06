"""Independent PSD/source-package read-back. Run after psd.cjs and design-ui.cjs."""
from test_paths import output
import io,json,subprocess,zipfile,xml.etree.ElementTree as ET
from PIL import Image
psd=Image.open(output('wallprint-layer-test.psd'));psd.load()
reference=Image.open(output('wallprint-layer-test.png')).convert('RGB')
assert psd.convert('RGB').tobytes()==reference.tobytes()
assert psd.info['icc_profile'][36:40]==b'acsp'
subprocess.run(['magick',output('wallprint-layer-test.psd[1]'),output('wallprint-layer-top.png')],check=True)
top=Image.open(output('wallprint-layer-top.png')).convert('RGBA')
assert top.getpixel((0,0))[3]==0 and top.getpixel((10,12))==(224,128,32,255)
result=subprocess.run(['magick','identify','-format','%s %x %y\n',output('wallprint-layer-test.psd')],capture_output=True,text=True,check=True).stdout
assert result.startswith('0 101.25 99.75') and len(result.splitlines())==3
with zipfile.ZipFile(output('wallprint-layer-package.zip')) as z:
    manifest=json.loads(z.read('layer-manifest.json'));p=manifest['panel']
    name=next(n for n in z.namelist() if n.endswith('.psd'))
    image=Image.open(io.BytesIO(z.read(name)));image.load()
    assert image.size==(p['pxW'],p['pxH']) and image.info['icc_profile'][36:40]==b'acsp'
    root=ET.fromstring(z.read('nguon-master.svg'))
    for layer_id in ['layer-background','layer-forms','layer-brand']:
        assert root.find("{http://www.w3.org/2000/svg}g[@id='%s']"%layer_id) is not None
    assert p['row']==1 and p['overlapBottom']==0
print('PASS: independent PSD merged/layer pixels, alpha, ICC, resolution and complete source package/XML')
