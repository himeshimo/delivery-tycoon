"""Run the native input/recording harness against five distinct routes."""
from base import HERE,ROOT,W,read,write,subprocess,sys
RUN=W/'runs'
if __name__=='__main__':
    port,*extras=sys.argv[1:]
    # Retain earlier measurements and footage on repeated trials.
    from base import T,shutil
    from time import time_ns
    previous=W/'trials'/str(time_ns())
    for key in extras:
        assert key.isalnum()
        for ext in ['.mp4','.json']:
            f=T/(key+ext)
            if f.is_file():
                previous.mkdir(exist_ok=True,parents=True)
                shutil.copy2(f,previous/f.name)
    script=RUN/'motion.cjs'
    base=read(ROOT/'native033/drive.cjs')
    rec=base[base.index('function recorder('):base.index('let movie')].replace('recorder(cdp)','recorder(cdp,label)').replace('91,maxWidth','88,maxWidth').replace("'18','-movflags'","'21','-movflags'").replace("cdp.on('Page.screencastFrame',e=>{","const onframe=e=>{").replace(" })\n return {\n   start:"," }\n cdp.on('Page.screencastFrame',onframe)\n return {\n   start:").replace("assert(times.length>=20)","cdp.off('Page.screencastFrame',onframe);assert(times.length>=20)")
    write(script,read(HERE/'motion.cjs')+'\n'+rec)
    subprocess.run(['node',str(script),port,*extras],cwd=ROOT,check=True)
