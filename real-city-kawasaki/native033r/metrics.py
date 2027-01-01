"""Aggregate the fixed-distance test without re-recording or filling absent runs."""
import argparse
import csv
from datetime import datetime
import json
import math
from pathlib import Path
from statistics import mean, median

HERE = Path(__file__).resolve().parent
WORK = HERE.parent/'work/native033r'
TEST = WORK/'tests'
VERSIONS = {'u': '0.3.2-U', 'v': '0.3.3', 'r': '0.3.3-R'}
GROUPS = {'first': '初回', 'repeat': '再走', 'all': '全体'}
WINDOW = 12000
BINS = [1000/60, 1000/30, 50, 100, 200, 500, 1000]


def check(ok, what):
    if not ok:
        raise ValueError(what)


def csv_samples(path):
    samples = []
    with path.open(encoding='utf-8-sig', newline='') as f:
        for row in csv.reader(f):
            if not row:
                continue
            check(len(row)==7, path.name)
            t = datetime.strptime(row[0].strip(), '%Y/%m/%d %H:%M:%S.%f')
            if samples:
                check(t>samples[-1][0], 'GPU timestamps in '+path.name)
            samples.append((t, *map(int, row[1:])))
    check(len(samples)>1, path.name)
    return samples


def gpu_summary(xs):
    _,util,mem,used,total,temp,clock = zip(*xs)
    check(min(total)==max(total) and max(used)<=min(total), 'GPU memory')
    return dict(samples=len(xs), busyPct=round(mean(util),2), busyP50=median(util),
                busyP95=sorted(util)[math.ceil(len(util)*.95)-1], busyMax=max(util),
                over95Pct=round(sum(x>=95 for x in util)*100/len(util),2),
                memBusyPct=round(mean(mem),2), usedMiB=round(mean(used),1),
                peakMiB=max(used),totalMiB=total[0],maxC=max(temp),
                clockMHz=round(mean(clock)),minClockMHz=min(clock))


def window12(dt):
    check(sum(dt)>=WINDOW,'Only full 12 second windows can be compared')
    t=0
    for i,d in enumerate(dt):
        if t+d>WINDOW+1e-6:
            return dt[:i]
        t+=d
    return dt


def frames(dt, fixed=0):
    n=len(dt)
    check(n and min(dt)>0 and all(map(math.isfinite,dt)), 'Invalid frame time')
    ordered=sorted(dt)
    # Same slowest-1% inverse-mean convention as engine-prep/performance.mjs.
    low=1000/mean(ordered[-math.ceil(.01*n):])
    bins=[]
    for cut in BINS:
        bins.append(sum(d<=cut if cut!=1000 else d<cut for d in dt)-sum(bins))
    bins.append(n-sum(bins))
    ms=fixed or sum(dt)
    return dict(frames=n,ms=round(ms,3),fps=round(n*1000/ms,2),low=round(low,2),
                maxMs=round(ordered[-1],1),over100=sum(d>100 for d in dt),
                atLeast1000=bins[-1],p50=round(median(dt),2),
                p95=round(ordered[math.ceil(.95*n)-1],2),
                p99=round(ordered[math.ceil(.99*n)-1],2),bins=bins)


def run_summary(r):
    dt=r['intervals']
    first=window12(dt)
    all_frames=frames(dt)
    stats=r['stats']
    check(all_frames['frames']==stats['frames'] and all_frames['over100']==stats['over100']
          and abs(all_frames['fps']-stats['fps'])<=.00501 and abs(all_frames['low']-stats['low'])<=.00501,
          'Frame aggregation differs from original harness')
    monitor=r['monitor']
    before,after=monitor['before'],monitor['after']
    draw=r['draw']
    count=len(dt)
    win=frames(first,WINDOW)
    win['tailMs']=round(max(0,WINDOW-sum(first)),3)
    # The frame ending outside the fixed-time window is never omitted from full runs.
    if len(first)<len(dt):
        win['nextFrameMs']=round(dt[len(first)],2)
    out=dict(**all_frames,m=round(r['observedM'],3),heap=round(after['JSHeapUsedSize']/1048576,1),
             heapBefore=round(before['JSHeapUsedSize']/1048576,1),groups=r['last']['geometries'],
             textures=r['last']['textures'],air=r['air'],stall=r['stall'],stepM=round(r['worstY'],4),
             render=round(r['totals']['post']['mean'],2),busy=round(monitor['mainBusyPct'],2),
             scriptMs=round((after['ScriptDuration']-before['ScriptDuration'])*1000/count,2),
             calls=round(draw['calls']/count,2),triangles=round(draw['triangles']/count),
             window12=win)
    peak=next(p for p in r['worst'] if p['i']==r['idx'])
    out['maxAtM']=round(peak['m'],2)
    return out


def aggregate(rows, fixed=False):
    if not rows:
        return None
    raw=[r for _,r,_ in rows]
    dt=[value for r in raw for value in (window12(r['intervals']) if fixed else r['intervals'])]
    count=len(rows)
    out=frames(dt,WINDOW*count if fixed else 0)
    q=[(name,v['window12'] if fixed else v) for name,_,v in rows]
    low=min(q,key=lambda r:r[1]['low'])
    worst=min(q,key=lambda r:r[1]['fps'])
    peak=max(q,key=lambda r:r[1]['maxMs'])
    most=max(q,key=lambda r:r[1]['over100'])
    out.update(n=count,medianFps=median(a['fps'] for _,a in q),worstFps=worst[1]['fps'],
               worstRun=worst[0],medianLow=median(a['low'] for _,a in q),worstLow=low[1]['low'],
               worstLowRun=low[0],maxRun=peak[0],mostOver100=most[1]['over100'],
               mostRun=most[0],runsOver100=sum(a['over100']>0 for _,a in q))
    if fixed:
        out['tailMs']=round(sum(a['tailMs'] for _,a in q),2)
    else:
        out.update(heap=round(mean(v['heap'] for _,v in q),1),
                   heapMax=max(max(v['heap'],v['heapBefore']) for _,v in q),
                   busy=round(mean(v['busy'] for _,v in q),2),
                   calls=round(sum(r['draw']['calls'] for r in raw)/len(dt),1),
                   triangles=round(sum(r['draw']['triangles'] for r in raw)/len(dt)),
                   air=sum(v['air'] for _,v in q),stall=sum(v['stall'] for _,v in q))
    return out


def metrics(partial, starts=range(1,4)):
    cases={}
    missing=[]
    raw={}
    gpus={}
    setups=[]
    trace={}
    for key,version in VERSIONS.items():
        for n in starts:
            label=key+str(n)
            jf,cf=TEST/(label+'.json'), TEST/(label+'-gpu.csv')
            if partial and not (jf.is_file() and cf.is_file()):
                missing.append(label)
                continue
            data=json.loads(jf.read_text('utf8'))
            if partial and len(data['runs'])<3:
                missing.append(label)
                continue
            check(not data['errors'] and not data['option'] and not data['video'] and len(data['runs'])==3
                  and data['title'].split()[2]==version and data['distance']==160, label)
            gpu=csv_samples(cf)
            raw[label]=data['runs']
            gpus[label]=gpu
            dest=cases[label]=dict(readyMs=data['readyMs'],runs=[],gpu=gpu_summary(gpu))
            for i,row in enumerate(data['runs']):
                cfg=row['setup']
                check(cfg['day'] and cfg['grade']==0 and cfg['shadows'] and row['mode']=='driver'
                      and row['riding'] and 160<=row['observedM']<162 and row['side']<.1,label)
                setups.append((data['browser'],data['start'],cfg))
                dest['runs'].append(run_summary(row))
    check(bool(setups),'No complete launches')
    browser,start,ref=setups[0]
    fields=['day','shadows','size','grade','gpu','heading','pitch','fov']
    for b,s,cfg in setups:
        check(b==browser and s==start and all(cfg[k]==ref[k] for k in fields) and
              cfg['start'][::2]==ref['start'][::2],'Browser, route or quality changed')
    pairs,windows={k:[] for k in GROUPS},{k:[] for k in GROUPS}
    summaries={}
    for k in VERSIONS:
        names=[x for x in cases if x.startswith(k)]
        for group in GROUPS:
            rows=[(name+'-'+str(i+1),r,cases[name]['runs'][i]) for name in names
                  for i,r in enumerate(raw[name]) if group=='all' or (group=='first')==(i==0)]
            pairs[group].append(aggregate(rows))
            windows[group].append(aggregate(rows,True))
        if not names:
            continue
        ready=[cases[name]['readyMs'] for name in names]
        summaries[k]=dict(meanMs=round(mean(ready),1),medianMs=median(ready),maxMs=max(ready),
                          gpu=gpu_summary([r for name in names for r in gpus[name]]))
        name,r,_=max(rows,key=lambda a:a[2]['maxMs'])
        trace[name]=[{a:p[a] for a in ['i','m','ms','post','walker','streetcars','town','land','city','forest','shops',
                                     'programs','geometries','textures','cars']} for p in r['worst'] if abs(p['i']-r['idx'])<=2]
    return dict(partial=partial,missing=missing,browser=browser,settings={k:ref[k] for k in fields},
                versions=list(VERSIONS.values()),order=sorted(cases,key=lambda k:gpus[k][0][0]),
                binsMs=['<=16.667','<=33.333','<=50','<=100','<=200','<=500','<1000','>=1000'],
                pairs=pairs,window12=windows,launches=summaries,cases=cases,trace=trace)


def document(d):
    lines=[]
    put=lines.append
    put('# 0.3.3-R　登戸南側の固定走行試験')
    if d['partial']:
        put('\n**開発中の部分集計。受入評価には使用しない。** 未取得・未完了の起動は '+ '、'.join(d['missing'])+'。')
    put('')
    put('[計測](driver.py) ／ [共通の走行入力と計時](../native033/drive.cjs) ／ [集計処理](metrics.py) ／ [数値と停止前後の抜粋](metrics.json)')
    put('')
    put('Windows 11、Core i5-13400F、RTX 4060、16 GB、Edge '+d['browser']+'。表示領域1600×900、実描画バッファ'
        +'×'.join(map(str,d['settings']['size']))+'、昼間・詳細・影あり。登戸駅南側、運転席の画角68度、方位0.851 rad、俯角0.115 rad。'
        '同じスクーターを停止状態から通常のW入力で発進させ、上限60 km/hで左車線を走る。時間に対して位置を強制しないため実移動距離と経過時間に小差がある。')
    put('')
    put('各版は独立したEdgeを3回起動し、起動ごとに初回1本と同じページで始点に戻した再走2本を計測する。録画・診断用の走行は別扱い。'
        '普段どおりの列車と交通を維持し、他車の位置は固定しない。起動順は '+' → '.join(d['order'])+'。u は0.3.2-U、v は0.3.3、r は0.3.3-R。')
    put('')
    put('## 同時間と同距離の比較')
    put('')
    put('平均FPSは当該フレーム総数を経過秒数で割る。1% Lowは長い順に全フレームの1%を切り上げて平均した間隔の逆数。'
        '走行ごとのFPSの中央値・最低値と、フレーム間隔の中央値・95・99パーセンタイルを区別した。P95・P99は昇順の順位を切り上げて取得。'
        '最大と分位点はms、停止は回数。100 msちょうどは超過に含めず、1秒ちょうどは1秒以上に含める。')
    put('')
    for key,title,note in [
        ('window12','各走の先頭12.0秒','毎回の開始時刻から12,000 msまでに終了したフレームを集計し、平均FPSの分母は1走あたり12.0秒に固定。窓の終端をまたぐ区間を短い区間とみなさず、分位点と1% Lowには完了した区間だけを使う。境界の未完了時間はJSONで確認でき、全区間の表には完全なフレームを含めた。'),
        ('pairs','160 m全区間','160 m到達を検出したフレームまで含める。所要時間の異なる全試行を保持。最大停止がある走行も除外していない。')]:
        put('### '+title)
        put('')
        put(note)
        put('')
        put('| 版 | 区分 | 本数 | 平均FPS | 走行別中央値 | 最低FPS | 1% Low | P50 | P95 | P99 | 最大 | 100 ms超 | 1秒以上 |')
        put('|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
        for group,label in GROUPS.items():
            for version,v in zip(d['versions'],d[key][group]):
                if v:
                    put(f"| {version} | {label} | {v['n']} | {v['fps']:.2f} | {v['medianFps']:.2f} | {v['worstFps']:.2f} | {v['low']:.2f} | {v['p50']} | {v['p95']} | {v['p99']} | {v['maxMs']} | {v['over100']} | {v['atLeast1000']} |")
        put('')
    put('### フレーム間隔の分布')
    put('')
    put('各区間の件数。左の上限を超えて次の上限までとし、最初の2境界は1/60秒・1/30秒を使用する。')
    put('')
    put('| 版 | 対象 | 計 | ≤16.67 | ≤33.33 | ≤50 | ≤100 | ≤200 | ≤500 | <1,000 | ≥1,000 ms |')
    put('|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
    for key,label in [('window12','12秒'),('pairs','160 m')]:
        for version,v in zip(d['versions'],d[key]['all']):
            if v:
                put(f"| {version} | {label} | {v['frames']} | "+' | '.join(map(str,v['bins']))+' |')
    put('')
    put('## 立ち上がり・描画・メモリ')
    put('')
    put('起動はページ遷移の開始から操作可能表示までの秒数。描画呼出と三角形は各走のレンダラー累積値を全フレーム数で割った概算。'
        '記録の開始と終了に各1フレーム程度のずれを含み得る。描画処理の負荷が同じ比率で変わるとは限らない。')
    put('')
    put('| 版 | 平均起動 | 起動中央値 | 最長起動 | 呼出/フレーム | 三角形/フレーム | 主スレッド平均% | JS終了時平均MiB | JS前後最大MiB |')
    put('|---|---:|---:|---:|---:|---:|---:|---:|---:|')
    for k,v in zip(VERSIONS,d['pairs']['all']):
        if v:
            r=d['launches'][k]
            put(f"| {VERSIONS[k]} | {r['meanMs']/1000:.2f} | {r['medianMs']/1000:.2f} | {r['maxMs']/1000:.2f} | {v['calls']} | {v['triangles']:,} | {v['busy']} | {v['heap']} | {v['heapMax']} |")
    put('')
    put('主スレッドはEdgeのTaskDuration増分を同じ計測区間の単調時計の差で割った値の各走平均。待ち時間を含み、PC全体のCPU使用率とは異なる。JSヒープは同じ画面の前後に取得したJSHeapUsedSizeのみで、ブラウザーの全メモリや描画途中の最大値は示さない。')
    put('')
    put('| 版 | GPU標本数 | 平均% | 中央値% | P95% | 使用率95%以上の割合% | メモリ稼働% | VRAM平均MiB | VRAM最大/総量MiB |')
    put('|---|---:|---:|---:|---:|---:|---:|---:|---:|')
    for k,s in d['launches'].items():
        g=s['gpu']
        put(f"| {VERSIONS[k]} | {g['samples']} | {g['busyPct']} | {g['busyP50']} | {g['busyP95']} | {g['over95Pct']} | {g['memBusyPct']} | {g['usedMiB']} | {g['peakMiB']}/{g['totalMiB']} |")
    put('')
    put('nvidia-smiを約0.5秒間隔で取得。起動準備・始点への戻し・終了を含むGPU全体の標本集計で、同時に開いた別画面の負荷も含む。メモリ稼働率は容量の占有率とは異なる。'
        'フレームとGPU計測の時計は同期しておらず、短時間の停止と特定の転送・GPU待ちを直接対応付けることはできない。')
    put('')
    put('## 各走の内訳')
    put('')
    put('| 起動・走行順 | 起動秒 | 距離m | 走行秒 | 平均FPS | 1% Low | 最大ms | 最大時m | 100 ms超 | 1秒以上 | JS終了MiB | 呼出/フレーム | 三角形/フレーム |')
    put('|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|')
    for name in d['order']:
        case=d['cases'][name]
        for index,v in enumerate(case['runs']):
            ready=f"{case['readyMs']/1000:.2f}" if index==0 else '—'
            put(f"| {name}-{index+1} | {ready} | {v['m']:.2f} | {v['ms']/1000:.2f} | {v['fps']:.2f} | {v['low']:.2f} | {v['maxMs']} | {v['maxAtM']} | {v['over100']} | {v['atLeast1000']} | {v['heap']} | {v['calls']:.1f} | {v['triangles']:,} |")
    put('')
    put('## 停止の集中と比較上の制約')
    put('')
    for version,v in zip(d['versions'],d['pairs']['all']):
        if v:
            summary=f"- {version} の最長間隔は {v['maxRun']} で {v['maxMs']} ms。"
            if v['over100']:
                summary+=f"100 ms超は{v['n']}走中{v['runsOver100']}走で計{v['over100']}回。1走の最多は{v['mostOver100']}回。"
            else:
                summary+='100 ms超は観測されなかった。'
            put(summary)
    put('')
    put('[前回の計測](../native033/README.md) で0.3.3は100 ms超が38回、うち34回が1走に集中し最長1,533.4 msだった。今回は旧版も同じ計測器で再走した。'
        '特定の停止が反復しなければ、その原因の解消を新しい処理だけに帰することはできない。画質と経路を合わせても、他プロセスのGPU占有、キャッシュやメモリ回収、運行中の車両、測定順の影響は残る。'
        '今回の計測中はv1での地形生成、u3終盤での集計処理など別作業が一部重なった可能性がある。過去の0.3.2-Uの45.63 FPS・1% Low 15.51と今回の同時期の基準は分けて評価する。')
    put('')
    put('全9起動の測定が揃った状態で `python -B native033r/metrics.py` を実行する。未完時の `--partial` はwork/native033rにだけ暫定出力し、欠測の代入を行わない。')
    return '\n'.join(lines)+'\n'


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--partial',action='store_true',help='Allow absent launches, write only to private work tree')
    args=p.parse_args()
    d=metrics(args.partial)
    text=document(d)
    folder=WORK if args.partial else HERE
    data=json.dumps(d,ensure_ascii=False,indent=2,allow_nan=False)
    (folder/'metrics.json').write_text(data+'\n',encoding='utf8',newline='\n')
    (folder/'metrics.md').write_text(text,encoding='utf8',newline='\n')
    print('Complete launches:',d['order'],'Absent:',d['missing'])
    for v,row in zip(d['versions'],d['pairs']['all']):
        if row:
            print(v, row['n'],row['fps'],row['low'],row['maxMs'],row['over100'],row['atLeast1000'])


if __name__=='__main__':
    main()
