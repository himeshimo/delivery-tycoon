"""Different starts and throttles to localize a repeated pause. Excluded from the main comparison."""
import json,sys,subprocess,os
from driver import make,ROOT,W
from build import HERE,read,write,once
def run(port):
    assert not os.getenv('RC_OPTION')
    source=read(make())
    source=once(source,'const setup=await p.evaluate(prepare,start)\n   if(i)assert.deepEqual(setup,report.runs[0].setup)',"""const [offset,cap]=[[0,17],[24,17],[0,10],[0,10],[24,17],[0,17]][i]
   const pose=start.slice()
   pose[3]+=Math.sin(start[5])*offset;pose[4]+=Math.cos(start[5])*offset
   const setup={...await p.evaluate(prepare,pose),offset,cap}""")
    source=source.replace('drive({distance,video})','drive({distance,video,capV})').replace('p.evaluate(drive,{distance,video})','p.evaluate(drive,{distance,video,capV:cap})')
    source=once(source,'snapshot(++n,now-then)','snapshot(++n,now-then);if(capV<17)w.key("KeyW",w.pace<capV)')
    source=once(source,'return {...result,intervals','return {...result,sequence:Array.from({length:n},(_,i)=>row(i+1)),intervals')
    file=W/'localize.cjs'
    write(file,source)
    subprocess.run(['node',str(file),port,'focus', '6','--distance=116'],check=True,cwd=ROOT)
def save():
    report=json.loads(read(W/'tests/focus.json'))
    assert len(report['runs'])==6 and not report['errors']
    rows=[]
    for r in report['runs']:
        s=r['setup']
        assert r['air']==0 and s['shadows'] and s['grade']==0
        seq=r['sequence']
        def summary(match):
            subset=[(i,y) for i,y in enumerate(seq) if match(y)]
            idx,t=max(subset,key=lambda item:item[1]['ms'])
            p=seq[max(0,idx-1)]
            return [round(t['m']+s['offset'],2),round(t['clock']-r['first']['clock']),t['ms'],max(p['post'],t['post'])]
        rows.append([s['offset'],min(16.67,s['cap']),*summary(lambda t:59<=t['m']+s['offset']<=67),
                     *summary(lambda t:6400<=t['clock']-r['first']['clock']<=7100),
                     *summary(lambda t:True)])
    md=['# 登戸　開始位置と速度を変えた追加試験','',
        '配布用の0.3.3-Rで追加実施。同一ページで116 mずつ6走、設定は詳細・昼・影あり。元の始点から車線に沿って24 m進めて発進する条件と、約10 m/sでアクセルを断続する条件を設けた。走行順は表の通り。主比較の27走には含めない。距離は元の始点からの投影距離。時刻は走行開始の記録から各観測点までの経過時間。','',
        '各区間のフレーム間隔の最大値を示す。描画欄は該当フレームと直前に計測した描画呼び出しの長い方。値はms、距離はm、速度上限はm/s。','',
        '| 始点 | 上限 | 59～67 m内の地点 | 時刻 | 間隔 | 描画 | 6.4～7.1秒内の地点 | 時刻 | 間隔 | 描画 | 全走行の最長地点 | 時刻 | 間隔 | 描画 |',
        '|'+'---:|'*14]
    for row in rows:md.append('| '+' | '.join(map(str,row))+' |')
    md+=['','同じ時刻と同じ地点の窓が一部重なる。速度や出発地点を変えると周囲の交通、読み込む物体、街区の入れ替えも変わる。描画呼び出し時間にはGPU待ちも含み得る。試験手順は [localize.py](localize.py)。']
    print(*rows,sep='\n')
    write(HERE/'localize.md','\n'.join(md)+'\n')
if __name__=='__main__':
    if len(sys.argv)>1:run(sys.argv[1])
    save()
