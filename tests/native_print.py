"""Integration/read-back of actual 16-bit exports and one important wrong-size gate."""
from test_paths import output
import json,subprocess,tempfile
from pathlib import Path
import numpy as np
import tifffile
from PIL import Image
root=Path(__file__).resolve().parents[1];fixture=Path(output('deka-native-test'));job=json.loads((fixture/'job-10.json').read_text());p=job['plan'];W,H=p['widthPx'],p['heightPx']
with tempfile.TemporaryDirectory() as td:
    td=Path(td);y,x=np.mgrid[:H,:W];source=np.stack([(x*13+y*7)%65536,(x*31+y*17)%65536,(x*5+y*29)%65536],axis=-1).astype(np.uint16);master=td/'master.tif';tifffile.imwrite(master,source,photometric='rgb',compression='deflate',metadata=None)
    import sys
    cmd=[sys.executable,str(root/'native-print/export_native.py'),'--job',str(fixture/'job-10.json'),'--master',str(master),'--out',str(td/'out')]
    subprocess.run(cmd,check=True,capture_output=True,text=True)
    report=json.loads((td/'out/qc-report.json').read_text());assert report['status']=='technical_pass' and report['allChecksPassed'];assert all(v['equal'] for v in report['seams'])
    for v,record in zip(p['panels'],report['files']):
        file=td/'out'/record['name'];got=tifffile.imread(file);off=v['trimOffsetPx'];core=got[off['y']:off['y']+v['pxCoreH'],off['x']:off['x']+v['pxCoreW']]
        assert got.dtype==np.uint16 and np.array_equal(core,source[:,v['pxX']:v['pxCoreX1']]),'All 16-bit core samples must be unchanged'
        with Image.open(file) as im:
            assert im.tag_v2[258]==(16,16,16) and im.tag_v2[34675][36:40]==b'acsp'
            assert abs(im.width/float(im.tag_v2[282])*25.4-v['printW']*10)<1e-4
    bad=subprocess.run(cmd[:-1]+[str(td/'wrong-size')]+['--job',str(fixture/'job-150.json')],capture_output=True,text=True);assert bad.returncode and 'production requires' in bad.stderr,bad.stderr
    review=subprocess.run([sys.executable,str(root/'native-print/export_native.py'),'--job',str(fixture/'job-150.json'),'--master',str(master),'--out',str(td/'review'),'--review'],capture_output=True,text=True);assert review.returncode==0,review.stderr
    wrong_ratio=td/'wrong-ratio.tif';tifffile.imwrite(wrong_ratio,source[:max(1,H//2)],photometric='rgb',metadata=None)
    wrong_review=subprocess.run([sys.executable,str(root/'native-print/export_native.py'),'--job',str(fixture/'job-150.json'),'--master',str(wrong_ratio),'--out',str(td/'wrong-ratio-review'),'--review'],capture_output=True,text=True);assert wrong_review.returncode and 'wall ratio' in wrong_review.stderr
    r=json.loads((td/'review/qc-report.json').read_text());assert r['reviewOnly'] and r['status']=='review_only' and all(v['name'].startswith('REVIEW_ONLY') for v in r['files'])
print('PASS: native TIFF RGB16 cores unchanged, ICC/physical size, bleed and shared overlap; wrong-size final blocked and review clearly marked')
