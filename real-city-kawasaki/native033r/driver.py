"""One instrumented version of the pinned road test, shared unchanged between editions."""
from pathlib import Path
import sys,subprocess
HERE=Path(__file__).resolve().parent
ROOT=HERE.parent
W=ROOT/'work/native033r'
def make():
    W.mkdir(exist_ok=True,parents=True)
    source=(ROOT/'native033/drive.cjs').read_text('utf8')
    source=source.replace('../native031/', '../../native031/').replace('../engine-prep/','../../engine-prep/').replace('../work/native033/tests','tests')
    source=source.replace('const before=await metrics()',"""const before=await metrics()
   await p.evaluate(()=>{const i=RC031.renderer.info;i.autoReset=false;i.reset()})""")
    source=source.replace('const after=await metrics()',"""const after=await metrics()
   row.draw=await p.evaluate(()=>{const i=RC031.renderer.info;const d={...i.render};i.autoReset=true;i.reset();return d})""")
    source=source.replace('shadows:r.post.shading','day:!RCViews.state().night,shadows:r.post.shading')
    source=source.replace("'?playtest=1'", "'?playtest=1&'+(process.env.RC_OPTION||'')")
    source=source.replace('const report={readyMs:', 'const report={option:process.env.RC_OPTION||"",readyMs:')
    source=source.replace('   save()',"""   row.draw.callsPerFrame=row.draw.calls/row.intervals.length
   save()""")
    source=source.replace("   console.log(label,i+1,row.observedM,row.side,row.air,row.stats||report.movie,row.monitor.mainBusyPct,after.JSHeapUsedSize/1048576)","   console.log(label,i+1,row.stats?.fps.toFixed(1),row.stats?.maxMs.toFixed(1),row.draw.callsPerFrame.toFixed(0),Math.round(row.draw.triangles/row.intervals.length))")
    source=source.replace("   const before=await metrics()", """   const option=process.env.RC_OPTION||''
   const variant=option==='sweep'?['normal','noReuse','noRanges','noHidden','noAhead','noHold','normal'][i]:option
   const finish=option?await require('../../native033r/profile.cjs').begin(p,cdp,variant):null
   const before=await metrics()""")
    source=source.replace('   if(movie){await p.waitForTimeout',"""   if(finish)row.probe=await finish(row)
   if(movie){await p.waitForTimeout""")
    if 'RC_OPTION' in __import__('os').environ and __import__('os').getenv('RC_OPTION'):
        t=(ROOT/'native031/test.cjs').read_text('utf8').replace("const time=Date.now()", """await p.addInitScript(()=>{
    const info=window.rcStartup={}
    for(const name of ['compileShader','linkProgram','texImage2D','texSubImage2D','bufferData','bufferSubData']){
     const proto=WebGL2RenderingContext.prototype,original=proto[name],one=info[name]={n:0,ms:0,max:0}
     proto[name]=function(...args){if(info.done)return original.apply(this,args)
      const start=performance.now(),result=original.apply(this,args),d=performance.now()-start
      one.n++;one.ms+=d;one.max=Math.max(one.max,d)
      return result
     }
    }
   })
   const time=Date.now()""").replace('../work/native031/tests','tests')
        (W/'startup.cjs').write_text(t,encoding='utf8',newline='\n')
        source=source.replace('../../native031/test.cjs','./startup.cjs').replace('const save=()=>','report.gl=await p.evaluate(()=>{rcStartup.done=true;return rcStartup});const save=()=>')
    file=W/'driver.cjs'
    file.write_text(source,encoding='utf8',newline='\n')
    return file
def execute(args):
    fn=make()
    sample=W/'tests'/(args[1]+'-gpu.csv')
    sample.parent.mkdir(exist_ok=True)
    with sample.open('wb') as f:
        proc=subprocess.Popen(['nvidia-smi','--query-gpu=timestamp,utilization.gpu,utilization.memory,memory.used,memory.total,temperature.gpu,clocks.sm','--format=csv,noheader,nounits','-lms','500'],stdout=f)
        try:subprocess.run(['node',str(fn),*args],check=True,cwd=ROOT)
        finally:
            proc.terminate()
            proc.wait()
if __name__=='__main__':execute(sys.argv[1:])
