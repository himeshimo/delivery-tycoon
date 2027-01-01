"""Preserve prior assertions and explicitly account for the two approved route edits."""
import sys,subprocess,json
from build import ROOT,W,D,ORIG,read,write
def load(dir,name):
    return json.loads(read(dir/'app/data'/name))
v,r=[load(d,'traffic.json') for d in [ORIG,D]]
assert r['nodes']==v['nodes']
assert len(r['edges'])==len(v['edges'])+1 and [i for i,x in enumerate(v['edges']) if x!=r['edges'][i]]==[93]
assert r['edges'][-1][:2]==[479,562] and r['edges'][93][:7]==v['edges'][93][:7]
assert [i for i,x in enumerate(v['signals']) if x!=r['signals'][i]]==[57] and len(r['signals'])==len(v['signals'])
assert len(r['rcStops'])==4
a,b=[load(d,'overpasses.json') for d in [ORIG,D]]
assert len(a['chains'])==len(b['chains'])==20 and [i for i,x in enumerate(a['chains']) if x!=b['chains'][i]]==[8]
src=ROOT/'native032r/cross-check.py'
s=read(src).replace("traffic['edges'][:n]==old['edges']","all(e==traffic['edges'][i] for i,e in enumerate(old['edges']) if i!=93)").replace("len(traffic['edges'])==n+1","len(traffic['edges'])==n+2")
sys.path.insert(0,str(src.parent))
sys.argv=['cross-check.py',str(D)]
exec(s,{'__file__':str(src)})
# The old unit test extracts class bodies without their module-level options.
s=read(ROOT/'native033/perf-check.mjs').replace("'./perf-cache.mjs'","'./fused/app/perf-cache.mjs'")
s='globalThis.rcSkipHold=false;globalThis.rcSkipBake=false;\n'+s
file=W/'perf-check.mjs'
write(file,s)
for cmd in [['node',str(file),str(D)],['node','native032r/rail-check.mjs',str(D)],['node','native033r/seki-check.mjs',str(D)]]:
    subprocess.run(cmd,cwd=ROOT,check=True)
