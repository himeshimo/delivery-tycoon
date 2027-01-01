"""Offline deployment audit. Compare payloads instead of trusting filenames."""
import re,json,hashlib,sys,zipfile
from pathlib import Path
from build import text,R,OLD,INPUT,REF,validate,WORK,HERE,oid

def normalized(f):return text(f).replace('?v=84','?v=90')
def audit(d):
    changes=validate()
    expected=json.loads(text(WORK/'fused-audit.json'))
    groups={key:[n for n in expected if expected[n]==key] for key in set(expected.values())}
    assert set(expected)=={s for s in changes if s.startswith('app/')}-{ 'app/logos/mybasket.png' }
    assert len(groups['direct'])==157
    for n in groups['direct']:assert oid((d/n).read_bytes())==changes[n],n
    for n in groups['revision']:assert normalized(R/n)==text(d/n),n
    for n in ['app/crossings.js','app/signals.js','app/overpasses.js','app/walker.js',
              'app/traffic-follow.js','app/render-prep.mjs','app/rail-signs.mjs','app/views.js',
              'app/views-map.js','app/station-art.js','app/rc-plaza-data.js','app/plaza-district.js',
              'app/plaza-shops.js','app/plaza-road.js','app/plaza-garden.js','app/plaza-vehicles.js',
              'app/rc-shops.js','app/noborito.js','app/noborito-inside.js','app/yuen.js','app/visibility.js']:
        assert normalized(R/n)==text(d/n),n
    # No other silent changes to the previous local deployment.
    local={'index.html','app/data/shops.json','app/rc-district.js'}
    for f in R.rglob('*'):
        n=f.relative_to(R).as_posix()
        if not f.is_file() or n in local or n in expected:continue
        if f.suffix in ('.js','.mjs'):assert normalized(f)==text(d/n),n
        else:assert f.read_bytes()==(d/n).read_bytes(),n
    assert not (d/'app/logos/mybasket.png').exists()
    for p in ('fonts','photos'):
        for name,row in json.loads(text(HERE/(p+'.json'))).items():
            h=row[1] if p=='fonts' else row
            assert hashlib.sha256((d/p/Path(name).name).read_bytes()).hexdigest()==h
    for f in (d/'app').glob('*.js'):
        data=text(f)
        assert '?v=84' not in data and '<<<<<<<' not in data,f
        for mod in re.findall(r'(?:from\s*|import\s*[\(]?\s*)["\'](\.[./][^?"\']+\.(?:js|mjs))',data):
            assert (f.parent/mod).is_file(),(f,mod)
    main=text(d/'app/main.js')
    for marker in ('litPictures(light.adopt)','shops.inlay(','rcRetail = await district(','preparePrograms(renderer','const rcBridge=','rcFrontLimit','rcViews = createViews('):
        assert marker in main,marker
    assert '0.3.2-U' in text(d/'index.html')
    print('verified',d,{k:len(v) for k,v in groups.items()})
    return groups
def verify_zip(folder):
    zip_path=folder/'REAL-CITY-0.3.2-U-personal.zip'
    name=zip_path.name.removesuffix('-personal.zip')
    unpack=folder/name
    assert hashlib.sha256(zip_path.read_bytes()).hexdigest()==text(Path(str(zip_path)+'.sha256')).split()[0]
    with zipfile.ZipFile(zip_path) as archive:
        files=text(unpack/'SHA256SUMS.txt').splitlines()
        assert len(archive.namelist())==len(files)+1
        for s in files:
            sha,filename=s.split('  ',1)
            data=archive.read(name+'/'+filename)
            assert data==(unpack/filename).read_bytes() and hashlib.sha256(data).hexdigest()==sha,filename
            if filename.startswith('city/'):assert (WORK/'fused'/filename[5:]).read_bytes()==data
        assert archive.read(name+'/SHA256SUMS.txt')==(unpack/'SHA256SUMS.txt').read_bytes()
        assert archive.getinfo(name+'/Start-Mac.command').external_attr>>16&0o111
    print('ZIP and extracted deployment match',len(files),'files')
if __name__=='__main__':
    audit(WORK/'fused')
    if '--package' in sys.argv:verify_zip(WORK)
