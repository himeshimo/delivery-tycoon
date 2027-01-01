"""Rebuild the private manifest and verify the dual-platform archive."""
from build import destination,here,manifest,save,read,private,sha,root
import zipfile,hashlib
save(destination/'README.txt',read(here/'PLAY.md'))
save(destination/'CREDITS.txt',read(private/'CREDITS.txt')+'\n\n'+read(here/'BRAND.md'))
manifest(destination)
target=root/'../../../../outputs/REAL-CITY-0.4-DURVAN.1-personal.zip'
files=sorted(f for f in destination.rglob('*') if f.is_file())
with zipfile.ZipFile(target,'w',zipfile.ZIP_DEFLATED,compresslevel=3) as z:
    for f in files:
        name=destination.name+'/'+f.relative_to(destination).as_posix()
        info=zipfile.ZipInfo.from_file(f,name)
        info.create_system=3
        info.external_attr=(0o100755 if f.suffix=='.command' else 0o100644)<<16
        z.writestr(info,f.read_bytes(),compress_type=zipfile.ZIP_DEFLATED,compresslevel=3)
with zipfile.ZipFile(target) as z:
    assert len(files)==len(z.namelist())
    assert (z.getinfo(destination.name+'/Start-Mac.command').external_attr>>16)&0o111
    for f in files:
        assert hashlib.sha256(z.read(destination.name+'/'+f.relative_to(destination).as_posix())).hexdigest()==sha(f)
digest=sha(target)
save(target.with_suffix('.sha256'),digest+'  '+target.name)
print(digest,target.stat().st_size,'bytes',len(files),'verified')
