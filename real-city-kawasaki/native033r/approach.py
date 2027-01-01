"""Revisit the first 610 m of the arterial on a fresh launch, with per-stage instrumentation."""
from build import HERE,ROOT,W,read,write,once
import json,subprocess,sys
def probe(port,detail=False,cold=False):
    s=read(HERE/'motion.cjs').split('test(+port,async')[0]
    s=once(s,'while(progress<max-1.15)','while(progress<610)')
    s=once(s,'ok:!hit&&progress>=max-1.15','ok:!hit&&progress>=610')
    s=once(s,'if(ms.length%10===1)','if(ms.length%10===1||dt>100||floor==null)')
    s+="""
test(+port,async(p,run)=>{
 await p.waitForFunction(()=>document.body.dataset.ready==='1',null,{timeout:180000})
 const cdp=await p.context().newCDPSession(p)
 const name='endurance',params={name,route:data(name)}
 const setupInfo=await p.evaluate(setup,params)
 const finish=await require('../../../native033r/profile.cjs').begin(p,cdp,'normal')
 const drive=await p.evaluate(follow,params)
 const probe=await finish(drive)
 fs.writeFileSync(path.join(out,'approach.json'),JSON.stringify({setupInfo,probe,drive,errors:run.errors}))
 assert.deepEqual(run.errors,[]);assert.ok(drive.ok)
},{width:1600,height:900},'?playtest=1').catch(e=>{console.error(e.stack);process.exitCode=1})
"""
    if detail:
        s=once(s," const finish=await require",""" await p.evaluate(()=>{
   const r=RC031,v=r.renderer,g=v.getContext(),data=window.rcTrace=[]
   let label=null
   const t=performance.now(),mark=(k,d)=>data.push({k,d:+d.toFixed(2),time:Math.round(performance.now()-t),
        programCount:v.info.programs.length,material:label?.type,materialId:label?.id,matName:label?.name,
        tex:label?.map?.image?.width,height:label?.map?.image?.height,maps:['map','emissiveMap'].filter(name=>label?.[name])})
   const render=v.renderBufferDirect
   v.renderBufferDirect=function(a,b,c,m){
      label=m
      const d=performance.now(),result=render.apply(this,arguments),dt=performance.now()-d
      if(dt>30)mark('renderBufferDirect',dt)
      label=null
      return result
   }
   for(const k of ['linkProgram','getProgramParameter','getActiveUniform','getActiveAttrib','useProgram','getUniformLocation','getAttribLocation','getProgramInfoLog']){
     const orig=g[k]
     g[k]=function(){
       const a=performance.now(),y=orig.apply(this,arguments),dt=performance.now()-a
       if(dt>20||k==='linkProgram')mark(k,dt)
       return y
     }
   }
 })
 const finish=await require""")
        s=once(s," const probe=await finish(drive)"," const probe=await finish(drive);probe.details=await p.evaluate(()=>window.rcTrace)")
        s=once(s,"approach.json","material-local.json")
    if cold:
        assert detail
        s=once(s,"'?playtest=1'","'?playtest=1&noSignPrep=1'")
        s=once(s,"material-local.json","variant-local.json")
    script=W/'runs/approach.cjs'
    write(script,s)
    subprocess.run(['node',str(script),port],check=True,cwd=ROOT)
def report():
    source=json.loads(read(W/'tests/approach.json'))
    p=source['probe']
    h=p['info']
    r=source['drive']
    assert not source['errors'] and r['ok']
    t=0
    result=dict(length=r['metres'],seconds=r['seconds'],air=r['air'],off=r['off'],peak=max(r['ms']),over100=[],gc=p['gc'],
        changes=h['changes'],stages={k:v for k,v in h['stages'].items() if v['max']>4 or k.startswith('gl.')})
    for dt in r['ms']:
        t+=dt
        if dt>100:result['over100'].append([round(t,2),round(dt,2)])
    for label,name in [('cold','variant-local'),('prepared','material-local')]:
        f=W/'tests'/(name+'.json')
        if not f.exists():continue
        obj=json.loads(read(f))
        drive,probe=obj['drive'],obj['probe']
        assert not obj['errors'] and drive['ok']
        result[label]=dict(metres=drive['metres'],peakMs=round(max(drive['ms']),2),
            over100=sum(dt>100 for dt in drive['ms']),off=drive['off'],air=drive['air'],
            programs=[probe['info'][k]['programs'] for k in ('before','after')],
            events=[{k:e[k] for k in ('k','d','time','programCount','tex','height','material','maps') if k in e}
                    for e in probe['details']])
    write(HERE/'approach.json',json.dumps(result,indent=1)+'\n')
    print(result)
if __name__=='__main__':
    if '--detail' in sys.argv:
        cold='--cold' in sys.argv
        probe(sys.argv[1],True,cold)
        r=json.loads(read(W/'tests'/('variant-local.json' if cold else 'material-local.json')))
        print('peak',max(r['drive']['ms']),'ms',r['probe']['details'][:12])
    else:
        if len(sys.argv)>1:probe(sys.argv[1])
        report()
