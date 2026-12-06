"""Independent TIFF16 grid merge + final print read-back, including wrong-size failure."""
from test_paths import output
from pathlib import Path
import json,subprocess,sys,tempfile,hashlib,importlib.util
import numpy as np
import imagecodecs,tifffile
from PIL import Image

fixture=Path(output('pipeline-native'));root=Path(__file__).resolve().parents[1];p=json.loads((fixture/'grid-plan.json').read_text());W,H=p['intermediatePixels'];y,x=np.mgrid[:H,:W];reference=np.stack([(x*137+y*19)%65536,(x*71+y*911)%65536,(x*719+y*23)%65536],axis=-1).astype(np.uint16)
with tempfile.TemporaryDirectory() as td:
    td=Path(td);tiles=td/'tiles';tiles.mkdir()
    for t in p['tiles']:
        a,b,w,h=t['output'];(tiles/(t['id']+'.png')).write_bytes(imagecodecs.png_encode(reference[b:b+h,a:a+w]))
    def manifest(plan_path):
        records=[{'id':t['id'],'file':t['id']+'.png','sha256':hashlib.sha256((tiles/(t['id']+'.png')).read_bytes()).hexdigest()} for t in p['tiles']]
        (tiles/'results-manifest.json').write_text(json.dumps({'schema':'deka-grid-results-v1','gridPlanSha256':hashlib.sha256(plan_path.read_bytes()).hexdigest(),'complete':True,'provenance':'test fixture, not provider-signed','files':records}))
    manifest(fixture/'grid-plan.json')
    source_file=td/'source.png';Image.fromarray((reference[::2,::2]//257).astype(np.uint8)).save(source_file,icc_profile=(fixture/'sRGB.icc').read_bytes());prepared_plan={**p,'sourceSha256':hashlib.sha256(source_file.read_bytes()).hexdigest()};prepared_file=td/'prepare-plan.json';prepared_file.write_text(json.dumps(prepared_plan))
    prep=subprocess.run([sys.executable,str(root/'native-print/process_grid.py'),'prepare','--plan',str(prepared_file),'--source',str(source_file),'--icc',str(fixture/'sRGB.icc'),'--out',str(td/'inputs')],capture_output=True,text=True);assert prep.returncode==0,prep.stderr
    with Image.open(td/'inputs'/p['tiles'][0]['id'].__add__('.png')) as im:assert im.info['icc_profile']==(fixture/'sRGB.icc').read_bytes()
    cmd=[sys.executable,str(root/'native-print/process_grid.py'),'merge','--plan',str(fixture/'grid-plan.json'),'--tiles',str(tiles),'--icc',str(fixture/'sRGB.icc'),'--out',str(td/'merged')]
    result=subprocess.run(cmd,capture_output=True,text=True);assert result.returncode==0,result.stderr
    master=td/'merged/MASTER_MERGED_RGB16.tif';got=tifffile.imread(master);assert got.dtype==np.uint16 and np.array_equal(got,reference),'16-bit source samples must be unchanged on the shared raster'
    with Image.open(master) as im:
        assert im.tag_v2[258]==(16,16,16) and im.tag_v2[34675][36:40]==b'acsp'
        assert abs(im.width/float(im.tag_v2[282])*2.54-6.3)<1e-6
    report=json.loads((td/'merged/grid-qc.json').read_text());assert report['coverageComplete'] and not report['appearanceApproved'];assert report['rawAiOverlap']['meanAbsoluteDifference8bit']<1e-10
    final=subprocess.run([sys.executable,str(root/'native-print/export_native.py'),'--job',str(fixture/'job.json'),'--master',str(master),'--out',str(td/'print')],capture_output=True,text=True);assert final.returncode==0,final.stderr
    qc=json.loads((td/'print/qc-report.json').read_text());assert qc['outputFingerprint']==json.loads((fixture/'job.json').read_text())['outputFingerprint'];assert qc['allChecksPassed'] and all(v['equal'] for v in qc['seams']);assert len(qc['files'])==4
    for panel,file in zip(json.loads((fixture/'job.json').read_text())['plan']['panels'],qc['files']):
        pixels=tifffile.imread(td/'print'/file['name']);off=panel['trimOffsetPx'];core=pixels[off['y']:off['y']+panel['pxCoreH'],off['x']:off['x']+panel['pxCoreW']];assert np.array_equal(core,reference[:,panel['pxX']:panel['pxCoreX1']])
    finalized=subprocess.run([sys.executable,str(root/'native-print/process_grid.py'),'finalize','--plan',str(fixture/'grid-plan.json'),'--tiles',str(tiles),'--icc',str(fixture/'sRGB.icc'),'--job',str(fixture/'job.json'),'--out',str(td/'delivery')],capture_output=True,text=True);assert finalized.returncode==0,finalized.stderr
    assert json.loads((td/'delivery/print/qc-report.json').read_text())['allChecksPassed']
    smaller={**p,'targetPixels':[125,70],'physicalCm':[6.25,3.5],'sourceCrop':[.25,0,62.5,35]};small_plan=td/'smaller.json';small_plan.write_text(json.dumps(smaller));manifest(small_plan)
    down=subprocess.run([sys.executable,str(root/'native-print/process_grid.py'),'merge','--plan',str(small_plan),'--tiles',str(tiles),'--icc',str(fixture/'sRGB.icc'),'--out',str(td/'downsample')],capture_output=True,text=True);assert down.returncode==0,down.stderr
    reduced=tifffile.imread(td/'downsample/MASTER_MERGED_RGB16.tif');assert reduced.shape==(70,125,3)
    for px in [0,1,19,63,124]:
        sample=(px+.5)*126/125-.5;positions=np.arange(int(np.floor(sample-3*126/125)),int(np.ceil(sample+3*126/125))+1);distance=(sample-positions)/(126/125);coefficient=np.sinc(distance)*np.sinc(distance/3);coefficient[np.abs(distance)>=3]=0;coefficient/=coefficient.sum();expected=int(np.floor((reference[20,np.clip(positions,0,125),0]*coefficient).sum()+.5));assert reduced[20,px,0]==expected,'Global Lanczos sampling must retain one phase'
    manifest(fixture/'grid-plan.json')
    first=p['tiles'][0];a,b,w,h=first['output'];tampered=reference[b:b+h,a:a+w].copy();tampered[0,0,0]^=1;(tiles/(first['id']+'.png')).write_bytes(imagecodecs.png_encode(tampered));bad_hash=subprocess.run(cmd[:-1]+[str(td/'tampered')],capture_output=True,text=True);assert bad_hash.returncode and 'SHA256 mismatch' in bad_hash.stderr
    (tiles/(first['id']+'.png')).write_bytes(imagecodecs.png_encode(reference[b:b+h,a:a+w]));(tiles/'results-manifest.json').unlink();indexed=subprocess.run([sys.executable,str(root/'native-print/process_grid.py'),'index','--plan',str(fixture/'grid-plan.json'),'--tiles',str(tiles),'--out',str(tiles/'results-manifest.json')],capture_output=True,text=True);assert indexed.returncode==0,indexed.stderr
    assert 'not independently verified' in json.loads((tiles/'results-manifest.json').read_text())['provenance']
    altered_job=json.loads((fixture/'job.json').read_text());altered_job['settings']['focusX']=99;altered_file=td/'altered-job.json';altered_file.write_text(json.dumps(altered_job));stale=subprocess.run([sys.executable,str(root/'native-print/export_native.py'),'--job',str(altered_file),'--master',str(master),'--out',str(td/'stale')],capture_output=True,text=True);assert stale.returncode and 'Output settings fingerprint mismatch' in stale.stderr
    profile_changed=td/'changed-profile';profile_changed.mkdir();(profile_changed/'job.json').write_bytes((fixture/'job.json').read_bytes());(profile_changed/'sRGB.icc').write_bytes((fixture/'sRGB.icc').read_bytes()+b'changed');bad_icc=subprocess.run([sys.executable,str(root/'native-print/export_native.py'),'--job',str(profile_changed/'job.json'),'--master',str(master),'--out',str(td/'bad-icc')],capture_output=True,text=True);assert bad_icc.returncode and 'ICC content changed' in bad_icc.stderr
    # A different provider size must fail, rather than being silently stretched to fit.
    first=p['tiles'][0];(tiles/(first['id']+'.png')).write_bytes(imagecodecs.png_encode(reference[:2,:2]));manifest(fixture/'grid-plan.json');bad=subprocess.run(cmd[:-1]+[str(td/'wrong')],capture_output=True,text=True);assert bad.returncode and 'wrong dimensions' in bad.stderr
    assert (td/'wrong/INCOMPLETE.txt').exists()
print('PASS: actual 2D tile PNG16 decode, disk-backed merge preserves every RGB16 sample, TIFF ICC/dimensions, four bleed/overlap print cores/read-back and wrong-size rejection')

spec=importlib.util.spec_from_file_location('grid_engine',root/'native-print/process_grid.py');engine=importlib.util.module_from_spec(spec);spec.loader.exec_module(engine)
checker=np.zeros((32,64,3),dtype=np.uint16);checker[:,1::2]=65535;filtered=np.zeros((32,48,3),dtype=np.uint16);engine.resample_master(checker,filtered);assert filtered[:,12:-12,0].std()<6000,'High-frequency downsampling needs an antialiasing filter'
