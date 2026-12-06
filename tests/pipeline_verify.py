"""Read back the files produced by the real browser encoder/canvas test harness."""
from test_paths import output
import io,json,zipfile,hashlib
from PIL import Image

with zipfile.ZipFile(output('pipeline-final-ui.zip')) as z:
    qc=json.loads(z.read('qc-browser.json'));project=json.loads(z.read('project.json'));p=project['plan'];master=Image.open(output('pipeline-merged-ui.png')).convert('RGB');assembly=Image.new('RGB',(p['widthPx'],p['heightPx']))
    assert len(qc['files'])==4 and all(s['equal'] for s in qc['seams'])
    for panel,record in zip(p['panels'],qc['files']):
        data=z.read(record['name']);assert hashlib.sha256(data).hexdigest()==record['sha256'];image=Image.open(io.BytesIO(data));image.load();assert image.mode=='RGB' and image.size==(panel['pxW'],panel['pxH']);assert image.info['icc_profile'][36:40]==b'acsp'
        assert abs(image.width/image.info['dpi'][0]*2.54-panel['printW'])<1e-5
        off=panel['trimOffsetPx'];core=image.crop((off['x'],off['y'],off['x']+panel['pxCoreW'],off['y']+panel['pxCoreH']));assembly.paste(core,(panel['pxX'],panel['pxY']))
    assert assembly.tobytes()==master.tobytes(),'Final TIFF cores must reconstruct the actual merged master without another crop.'
with zipfile.ZipFile(output('pipeline-native-ui.zip')) as z:
    plan=json.loads(z.read('grid-plan.json'));results=json.loads(z.read('tiles/results-manifest.json'));assert results['gridPlanSha256']==hashlib.sha256(z.read('grid-plan.json')).hexdigest();assert results['complete'];assert plan['columns']==2 and plan['rows']==2;assert 'process_grid.py' in z.namelist() and 'export_native.py' in z.namelist()
    for tile in plan['tiles']:
        record=next(v for v in results['files'] if v['id']==tile['id']);assert record['sha256']==hashlib.sha256(z.read('tiles/'+record['file'])).hexdigest()
        im=Image.open(io.BytesIO(z.read('tiles/'+tile['id']+'.png')));assert im.size==tuple(tile['output'][2:])
    assert hashlib.sha256(z.read('source-original.png')).hexdigest()==plan['sourceSha256']
print('PASS: independent browser-final TIFF pixels/ICC/size/SHA read-back; four cores rebuild the merged master exactly; native ZIP contains real tiles, source SHA and executable tools')
