"""Windows, 1 Hz counters for the entire PC. No process inventory or wall clock."""
import csv, ctypes as c, json, subprocess, sys, time
from pathlib import Path

kernel = c.WinDLL('kernel32', use_last_error=True)
MiB = 1 << 20

class Memory(c.Structure):
    _fields_ = [('size',c.c_ulong),('load',c.c_ulong)] + [(name,c.c_uint64) for name in
        'physical free commit unused virtual available extra'.split()]

def system():
    idle, privileged, user = [c.c_uint64() for _ in range(3)]
    if not kernel.GetSystemTimes(c.byref(idle),c.byref(privileged),c.byref(user)):
        raise c.WinError()
    state=Memory(c.sizeof(Memory))
    if not kernel.GlobalMemoryStatusEx(c.byref(state)):
        raise c.WinError()
    return idle.value, privileged.value+user.value, round((state.physical-state.free)/MiB), round(state.physical/MiB)

def monitor(html, label, durations):
    dst=Path(__file__).resolve().parent
    if label not in ['previous','candidate','control','approach','reference','release','fixedOld','fixedNew']:
        raise ValueError('invalid label')
    cmd=['nvidia-smi','--query-gpu=utilization.gpu,utilization.memory,memory.used,memory.total',
         '--format=csv,noheader,nounits','--loop-ms=1000']
    with subprocess.Popen(cmd,stdout=subprocess.PIPE,text=True) as counters:
        old=system()
        origin=time.monotonic()
        def sample():
            nonlocal old
            gpu,mem,vram,total=map(int,next(csv.reader([counters.stdout.readline()])))
            cur=system()
            cpu=round(100*(1-(cur[0]-old[0])/max(1,cur[1]-old[1])),1)
            old=cur
            return [round(time.monotonic()-origin,2),gpu,mem,vram,total,cpu,cur[2],cur[3]]
        stats={'fields':['elapsed_s','gpu_pct','gpuMemoryActivity_pct','vram_MiB','vramTotal_MiB','cpu_pct','ram_MiB','ramTotal_MiB']}
        try:
            sample()
            stats['before']=[sample() for _ in range(6)]
            print('before',stats['before'],flush=True)
            with subprocess.Popen(['node',str(dst/'bench.cjs'),html,str(dst/(label+'.json')),*durations]) as run:
                records=stats['includingBoot']=[]
                while run.poll() is None:
                    records.append(sample())
                if run.returncode:
                    raise RuntimeError(label)
            stats['after']=[sample() for _ in range(5)]
        finally:
            counters.terminate()
    (dst/(label+'-system.json')).write_bytes((json.dumps(stats,separators=(',',':'))+'\n').encode())
    print('after',stats['after'])

if __name__=='__main__':
    monitor(sys.argv[1],sys.argv[2],sys.argv[3:] or ['300'])
