"""Reconcile the packaged runtime, both camera sets, telemetry and the encoded files."""
from base import HERE,ROOT,W,T,D,BASE,json,read,write,subprocess
from bundle import ARCHIVE,LABEL,check,digest
import hashlib

def load(p):return json.loads(p.read_bytes())
def movie(file):
    cmd=['ffprobe','-v','error','-show_entries','stream=codec_name,width,height,duration,nb_frames','-of','json',str(file)]
    stream,=json.loads(subprocess.check_output(cmd))['streams']
    assert stream['codec_name']=='h264' and stream['width']>=1200
    return float(stream['duration']),int(stream['nb_frames'])

def audit():
    check()
    # Verify that no dependency in the R runtime was patched in place.
    manifest=BASE.parent/LABEL.removesuffix('2')/'SHA256SUMS.txt'
    old={n[5:]:h for h,n in [row.split('  ',1) for row in read(manifest).splitlines()] if n.startswith('city/')}
    assert len(old)==2526
    for name,h in old.items():assert digest(BASE/name)==h,name
    ink=load(W/'ink.json')
    assert len(ink['sections'])==6 and all(abs(x['painted']-x['sampled'])<.05*x['painted'] for x in ink['sections'])
    assert digest(HERE/'nobo-route.mjs')==digest(D/'app/nobo-route.mjs')
    root=W/'comparison'
    data={}
    total=0
    keys=['bridge','nobo','side','seki','tama']
    for k in keys:
        path=T/(k+'.json')
        info=load(path)
        assert info['name']==k and info['ok'] and not info['errors'] and not info['air'] and not info['off'],k
        assert info['setup']['grade']==0 and info['setup']['shadows']
        secs,frames=movie(root/(k+'.mp4'))
        # Recorder appends a final still for 150ms. Concat and fps quantise the time base.
        assert abs(secs-info['film']['seconds']-.15)<.25 and frames>0,(k,secs,info['film'])
        data[k]={key:info[key] for key in ['metres','seconds','air','off','error','close','minGap','light','braking']}
        data[k].update(encodedSeconds=secs,frames=frames,captured=info['film']['frames'],stop=info.get('stop'),rear=info.get('rear'))
        total+=secs
    secs,_=movie(root/'drive.mp4')
    assert abs(secs-total)<.20
    subprocess.run(['node','native033r2/contact.mjs',str(D),*keys],cwd=ROOT,check=True)
    package=load(W/'package-check.json')
    assert package['sha256']==digest(W/ARCHIVE)
    audit=dict(baseCityFiles=len(old),package=package,previewChanges=load(W/'fused.json'),ink=ink,pack=load(W/'pack.json'),movies=data,seconds=secs)
    write(HERE/'tests.json',json.dumps(audit,indent=2,ensure_ascii=False,allow_nan=False)+'\n')
    print('R integrity',len(old),'R2 archive',package['files'],'comparison seconds',secs)
if __name__=='__main__':audit()
