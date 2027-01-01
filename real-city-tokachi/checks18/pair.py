"""Isolate two 60-second reproductions in the same desktop session. No process data."""
from pathlib import Path
from hashlib import sha256
import json
import subprocess
import sys

before=Path(sys.argv[1])
current=Path('REAL-CITY-TOKACHI-0.1.9.html')
poses=json.loads(Path('views/poses.json').read_bytes())
cmd=['nvidia-smi','--query-gpu=utilization.gpu,utilization.memory,memory.used',
     '--format=csv,noheader,nounits','--loop-ms=1000']
stats={'unit':['GPU %','memory utilization %','MiB'],'periodSeconds':1}
reverse='--reverse' in sys.argv[2:]
prefix='reverse' if reverse else 'segment'
jobs=[('pre',before),('post',current)]
for tag,html in (jobs[::-1] if reverse else jobs):
    if sha256(html.read_bytes()).hexdigest()!=poses['sha256'][tag]:
        raise ValueError('wrong comparison build')
    with subprocess.Popen(cmd,stdout=subprocess.PIPE,text=True) as sampler:
        def sample():
            return list(map(int,sampler.stdout.readline().strip().split(',')))
        try:
            row=stats[tag]={'before':[sample() for _ in range(6)]}
            dest=Path('evidence')/(prefix+'19-'+tag+'.json')
            with subprocess.Popen(['node','checks18/segment.cjs',str(dest),'720',str(html)]) as run:
                samples=row['includingBoot']=[]
                while run.poll() is None:
                    samples.append(sample())
                if run.returncode:
                    raise RuntimeError(tag)
            row['after']=[sample() for _ in range(3)]
            row['sha256']=sha256(dest.read_bytes()).hexdigest()
        finally:
            sampler.terminate()
Path('evidence/reverse19.json' if reverse else 'evidence/paired19.json').write_bytes((json.dumps(stats,indent=1)+'\n').encode())
