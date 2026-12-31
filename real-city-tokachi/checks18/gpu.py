"""Record system-wide counters only. No process inventory or identifiers."""
from pathlib import Path
import csv
import json
import subprocess
import sys

final = '--drive' in sys.argv
inspect = '--first-km' in sys.argv
html = 'REAL-CITY-TOKACHI-0.1.8-R.html'
jobs = [['node','checks18/drive.cjs',html,str(r),'evidence/'+f+'18r.json'] for r,f in [(1,'normal'),(16,'fast')]] if final else [['node','checks18/segment.cjs','evidence/repeat18r.json']]
cmd=['nvidia-smi','--query-gpu=utilization.gpu,utilization.memory,memory.used',
     '--format=csv,noheader,nounits','--loop-ms=1000']
if inspect:
    jobs=[['node','checks18/segment.cjs','evidence/firstkm18r.json','720']]
with subprocess.Popen(cmd,stdout=subprocess.PIPE,text=True) as monitor:
    def sample():
        return list(map(int,next(csv.reader([monitor.stdout.readline()]))))
    try:
        before=[sample() for _ in range(6)]
        print('before',before,flush=True)
        during=[]
        for cmd in jobs:
            probe=subprocess.Popen(cmd)
            stats=[]
            while probe.poll() is None:
                stats.append(sample())
            assert probe.returncode==0
            during.append(stats)
        after=[sample() for _ in range(6)]
    finally:
        monitor.terminate()
report={'unit':['gpu utilization %','memory utilization %','VRAM MiB'],
        'periodSeconds':1,'before':before,'includingBoot':during if final else during[0],'after':after}
Path('evidence/firstload18r.json' if inspect else 'evidence/load18r.json' if final else 'evidence/gpu18r.json').write_bytes((json.dumps(report,indent=1)+'\n').encode())
print('after',after)
