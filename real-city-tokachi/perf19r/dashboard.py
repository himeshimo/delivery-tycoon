"""Offline HTML companion to README.md, derived from the identical measurement files."""
import json
from html import escape
from pathlib import Path

CSS = """
:root{color-scheme:light;--fg:#1c302f;--muted:#516866;--line:#d8e0dc;--paper:#fbfcf8;--jade:#006858;--ink:#123937;--old:#647981;--sun:#e8b550;--warm:#fff2d4}
*{box-sizing:border-box}
body{margin:0;color:var(--fg);background:#eaf0ec;font:15px/1.6 "Yu Gothic UI","Hiragino Sans",sans-serif;font-variant-numeric:tabular-nums}
header{background:linear-gradient(118deg,#0d302f,#12443f);color:#fff;border-top:4px solid var(--sun)}
.wrap,main{max-width:1100px;margin:auto;padding:30px 28px}
h1,h2,h3,p{margin:0}
h1{font-size:clamp(28px,4vw,42px);line-height:1.3;letter-spacing:.01em;margin:10px 0}
h2{font-size:21px;line-height:1.45;margin-bottom:5px}
h3{font-size:16px}
small,.label,th,figcaption,footer{font-size:13px;color:var(--muted)}
header .label{color:#b4ded3;letter-spacing:.12em;font-size:12px;font-weight:650}
header p{font-size:14px;color:#e1f0eb}
nav{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
a{color:var(--jade);text-underline-offset:.21em}
header a{color:#fff}
section{background:var(--paper);border:1px solid var(--line);border-radius:17px;padding:25px 26px;margin-bottom:18px}
.summary{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:var(--line);border:1px solid var(--line);border-radius:13px;margin:18px 0;overflow:hidden}
.metric{background:white;padding:15px 18px}
.metric strong{display:block;font-size:clamp(22px,2.7vw,29px);color:var(--jade);font-weight:660;line-height:1.35}
.metric b{font-size:12px;font-weight:600}.mark{font-size:11px;margin-left:8px;color:var(--jade)}.alert .mark{color:#984a0b}
.metric.alert strong{color:#984a0b}
.metric strong i{font-style:normal;font-size:14px;font-weight:500}
.note{padding:11px 15px;background:var(--warm);border-radius:7px;color:#633c0b;font-size:14px}
.sub{font-size:14px;color:var(--muted)}
.scroll{overflow-x:auto}
table{border-collapse:collapse;width:100%;white-space:nowrap;margin:12px 0}
th{font-weight:500}
th,td{text-align:right;border-bottom:1px solid var(--line);padding:9px 10px}
th:first-child,td:first-child{text-align:left}
td:first-child{font-weight:650}
tr.current{color:#005449;background:#e0f0e9}
.chart{margin:15px 0;border-top:1px solid var(--line)}
.row{display:grid;grid-template-columns:minmax(12em,22%) 1fr 115px;align-items:center;border-bottom:1px solid var(--line);gap:12px;padding:9px 0}
.row>span:first-child{font-size:14px}
.val{font-size:13px;text-align:right;color:var(--old)}
.val b{color:var(--jade)}
.rails{display:grid;gap:4px;background:repeating-linear-gradient(90deg,var(--line) 0 1px,transparent 1px 25%)}
.rails i{height:7px;background:var(--old);border-radius:0 2px 2px 0}
.rails i+i{background:var(--jade)}
.legend{display:flex;gap:16px;font-size:13px;margin-top:14px}
.legend span:before{display:inline-block;content:"";width:14px;height:8px;background:var(--old);margin-right:6px}
.legend span+span:before{background:var(--jade)}
details{margin-top:18px}
summary{cursor:pointer;font-weight:600;color:var(--jade)}
footer{padding:3px 12px 18px;overflow-wrap:anywhere}
@media(max-width:700px){.wrap,main{padding:18px 12px}section{padding:17px 14px}.summary{grid-template-columns:repeat(2,1fr)}.metric{padding:11px 12px}.row{gap:7px;grid-template-columns:1fr 105px}.rails{grid-area:2/1/3/3}th,td{padding:7px 8px;font-size:14px}.sub,.note{font-size:13px}}
@media print{body{background:#fff}section{break-inside:avoid}header{color:black}header p,header a,header .label{color:var(--ink)}.wrap,main{padding:8px}nav a{display:none}}
"""


def table(headings, rows):
    head = ''.join(f'<th scope="col">{escape(str(i))}</th>' for i in headings)
    parts = [f'<div class="scroll"><table><thead><tr>{head}</tr></thead><tbody>']
    for row in rows:
        active = ' class="current"' if row[0].startswith('最終版') else ''
        cells = ''.join(f'<td>{escape(str(i))}</td>' for i in row)
        parts.append(f'<tr{active}>{cells}</tr>')
    return ''.join(parts) + '</tbody></table></div>'


def summary(previous, current):
    result = ['<div class="summary">']
    for name, k, unit, ok in [
        ('平均FPS', 'fps', '', current['fps'] >= 60),
        ('P99', 'p99', 'ms', current['p99'] <= 16.7 + 1e-6),
        ('最長フレーム', 'max', 'ms', current['max'] <= 50),
        ('50 ms超', 'over50', '回', not current['over50'])
    ]:
        fmt = ',d' if k == 'over50' else ',.3f' if k == 'fps' else ',.1f'
        klass = 'metric' if ok else 'metric alert'
        status = '達成' if ok else '要改善'
        result.append(f'<div class="{klass}"><b>{name}</b><span class="mark">{status}</span><strong>{current[k]:{fmt}} <i>{unit}</i></strong>'
                      f'<small>旧版 {previous[k]:{fmt}} {unit}</small></div>')
    return ''.join(result) + '</div>'


def bars(labels, old, new, current_label):
    end = max(max(old), max(new), .01)
    parts = [f'<div class="legend"><span>0.1.9</span><span>{escape(current_label)}</span></div><div class="chart">']
    for label, a, b in zip(labels, old, new):
        parts.append(f'<div class="row"><span>{escape(label)}</span><div class="rails" aria-hidden="true">'
                     f'<i style="width:{a/end*100:.2f}%"></i><i style="width:{b/end*100:.2f}%"></i></div>'
                     f'<span class="val">{a:.1f} ／ <b>{b:.1f}</b></span></div>')
    return ''.join(parts) + '</div>'


RELEASE = 'ea026d16f449ac162e3155c237c84120694c51ec000a7056620faddc76748eb2'


def read(root, label):
    return json.loads((root / (label + '.json')).read_bytes())


def checked(obj, version):
    assert obj['sha256'] == RELEASE, 'release HTML mismatch'
    assert obj['edge'] == version and obj['viewport'] == {'width': 1360, 'height': 768}
    assert not obj['errors'] and not obj['requests']
    return obj


def resource_rows(name, trial, system):
    from report import resources
    last = trial['runs'][-1]
    limit = system['before'][-1][0] + last['sinceLaunch']/1000 + last['seconds'] + 3
    loading = [r for r in system['includingBoot'] if r[0] <= limit]
    return [resources(name, '起動前', system['before']), resources(name, '起動・走行', loading)]


def render(root: Path, records, systems, details, versions):
    # Only add the released road test when both run log and PC sampler have
    # finished. The independent airport trial may already be available.
    prev, candidate = records[0][1], records[1][1]
    version = versions[0][2]
    labels = ['駅前 → 空港駐車場','1F チェックイン','1F 到着ロビー','2F 出発ロビー','2F 搭乗口',
              '2F 搭乗橋','3F 展望ホール','展望ホール → 駐車場']
    old, middle = [obj for _, _, obj in details]
    complete = all((root / (name+'.json')).is_file() for name in
                   ['release-inspect', 'release', 'release-system'])
    inspected = (root / 'release-inspect.json').is_file()
    final = checked(read(root, 'release-inspect'), version) if inspected else None
    airport_data = final if inspected else middle
    airport_version = '最終版' if inspected else '開発版'
    assert [i['index'] for i in airport_data['terminal']] == [i['index'] for i in old['terminal']]
    assert [i['index'] for i in old['terminal'][1:9]] == [89,90,91,92,93,94,95,89]
    for info in [old, middle]:
        assert [i['index'] for i in info['terminal']] == [i['index'] for i in airport_data['terminal']]
    airport = bars(labels, [r['first'] for r in old['terminal'][1:9]],
                   [r['first'] for r in airport_data['terminal'][1:9]], '0.1.9-R ' + airport_version)
    airport_table = ''
    change = ''
    if inspected:
        first = final['terminal'][1]['first']
        check = final['terminal'][4]['first']
        change = (f'<p class="note">シェーダーの事前準備を追加した後、初回の駐車場は'
                  f'{middle["terminal"][1]["first"]:,.1f} → <b>{first:,.1f} ms</b>、'
                  f'2F出発ロビーは{middle["terminal"][4]["first"]:,.1f} → <b>{check:,.1f} ms</b>。'
                  '両地点とも旧版より長い待ち時間が残りました。</p>')
        airport_table = table(['地点','旧版 ms','最終版 ms','開発版 ms','最終版の再訪 ms','最終版のコール','最終版の三角形'],
                              [[name, f"{old['terminal'][i]['first']:.1f}", f"{final['terminal'][i]['first']:.1f}",
                                f"{middle['terminal'][i]['first']:.1f}", f"{final['terminal'][i+9]['first']:.1f}",
                                final['terminal'][i]['calls'], final['terminal'][i]['triangles']] for i,name in enumerate(labels,1)])
    dev_rows = [(name.replace('改修', '開発版'), r) for name, r in records[1:]]
    primary = [('旧版', prev)]
    shown = [r[:] for r in systems if r[1] != '終了後']
    for row in shown:
        if row[0] == '改修':
            row[0] = '開発版'
    kinds = [('旧版', old), ('開発版', middle)]
    if inspected:
        kinds.insert(1, ('最終版', final))
    outcome = ''
    if complete:
        release = checked(read(root, 'release'), version)
        assert release['runs'] and all(r['cab'] and not (r['low'] or r['lost'] or r['error']) for r in release['runs'])
        curr = release['runs'][0]
        assert curr['gpu'] == prev['gpu']
        primary.extend(('最終版' if i == 0 else '最終版再走' + str(i), r)
                       for i, r in enumerate(release['runs']))
        shown[2:2] = resource_rows('最終版', release, read(root, 'release-system'))
        display = '最終試遊版'
        title = '0.1.9-R 最終試遊版と 0.1.9'
        duration = f"旧版 {prev['seconds']:.0f} 秒、最終版 {curr['seconds']:.0f} 秒。"
        heading = '最終版を測定済み。'
        if abs(curr['seconds'] - prev['seconds']) > 1:
            duration += '計測時間が異なるため参考比較です。'
        if abs(curr['seconds'] - candidate['seconds']) <= 1:
            outcome = (f'<p class="sub" style="margin-top:12px">空港の事前処理を修正する前の開発版との差は、'
                       f'平均 {curr["fps"]-candidate["fps"]:+.2f} FPS、P99 {curr["p99"]-candidate["p99"]:+.1f} ms、'
                       f'最長 {curr["max"]-candidate["max"]:+.1f} ms、50 ms超 {curr["over50"]-candidate["over50"]:+d} 回です。</p>')
        comparison = (f"起動前のGPU使用率は旧版 {shown[0][3]}%、最終版 {shown[2][3]}%。"
                      "PCの負荷が異なるため、改善幅のすべてをゲームの変更に帰属させることはできません。")
    else:
        curr = candidate
        primary.append(('開発版', curr))
        dev_rows = dev_rows[1:]
        display = '開発版'
        title = '0.1.9-R 開発版と 0.1.9'
        duration = '各300秒。'
        heading = '走行の数値は空港の事前処理を修正する前の開発版です。'
        comparison = f"起動前のGPU使用率は旧版 {shown[0][3]}%、開発版 {shown[2][3]}%。PCの負荷は同じではありません。"
    headings = ['試験','秒','到達 m','平均FPS','P95 ms','P99 ms','最大 ms','50 ms超','1秒超']
    def rows(source):
        return [[name, round(r['seconds']), round(r['distance']), f"{r['fps']:.3f}", f"{r['p95']:.1f}",
                 f"{r['p99']:.1f}", f"{r['max']:,.1f}", r['over50'], r['over1000']] for name, r in source]
    transfers = [[name, round(r['calls']), round(r['triangles']), r['longTasks'], r['missing'],
                  f"{r['heap'][1]/1048576:.1f}"] for name,r in primary+dev_rows]
    system_headers = ['試験','区間','GPU平均 %','VRAM最大 MiB','CPU平均 %','RAM最大 MiB']
    loads = [[r[k] for k in [0,1,3,5,6,8]] for r in shown]
    aux = [[name,stage['item'],f"{stage['frame']:.1f}",f"{stage['cpuSubmit']:.2f}",
            stage['calls'],stage['triangles']] for name,info in kinds for stage in info['ablation']]
    full_id = f'最終版 HTML SHA-256　<code>{RELEASE}</code>' if inspected else ''
    doc = f"""<!doctype html>
<html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>REAL CITY — TOKACHI 0.1.9-R　走行と空港の描画性能</title><style>{CSS}</style></head>
<body><header><div class="wrap"><nav><span class="label">REAL CITY　／　TOKACHI　　0.1.9-R</span>
<a href="../検証0.1.9-R.md">最終検証レポート ↗</a></nav>
<h1>走行と空港の描画性能</h1><p>Windows　／　Edge {escape(version)}　／　RTX 4060　／　1360 × 768　／　オフライン</p>
</div></header><main>
<section><h2>{title}</h2>
<p class="sub">国道236号から空港方面への等速走行。{duration}目標は平均60 FPS以上、P99が16.7 ms以下、50 ms超の停止ゼロです。</p>
<p class="sub"><b>{heading}</b> 上段が{display}、下段が同日計測の旧版です。</p>
{summary(prev,curr)}
{table(headings,rows(primary))}
<p class="note">{comparison}</p>
{outcome}
<details><summary>空港の事前処理を変更する前の開発版と追加試験</summary>
{table(headings,rows(dev_rows))}
<p class="sub">開発版2と旧追加2は同じ起点からの再走です。直前の走行時間は開発版が300秒、旧追加が90秒です。画質設定と経路は共通で、フレームの遅れに応じて走行距離が変わります。</p>
<a href="README.md">開発版の詳細と測定手順 ↗</a></details>
<details><summary>PC全体の負荷とゲームの描画量</summary>{table(system_headers,loads)}
{table(['試験','平均コール','平均三角形','長タスク数','街区欠落','ヒープ最大 MiB'],transfers)}</details>
</section>
<section><h2>空港到着から展望ホールまで</h2>
<p class="sub">旧版と{airport_version}の初回訪問。地点を切り替えてから最初のフレーム通知までにかかった時間です。単位はmsで、短いほど応答が速くなります。</p>
{airport}{change}
{airport_table}
<p class="sub">「開発版」は空港のシェーダー準備を追加する前の測定値です。各地点の描画量は、最後の18フレームの中央値です。</p></section>
<section><h2>部品別の描画量</h2><p class="sub">西2南11で一種類ずつ一時的に非表示にして、同じ視点から調べました。人物・交通やPC負荷の変動も含みます。</p>
<details><summary>灯器・店舗・植生・画面空間の陰影を比較</summary>
{table(['版','除外','中央値 ms','描画呼出 ms','コール','三角形'],aux)}
<p class="sub">baseは全表示、signalは灯体、shopsは店舗グループ、foliageは植生、AOは画面空間の陰影が対象。各条件で準備9フレーム後に46フレームを測定。</p></details>
</section><footer><p>{full_id}</p><p>正式受入前の試遊版。長時間の安定動作を保証するものではありません。
<a href="../検証0.1.9-R.md">検証0.1.9-R.md</a></p></footer>
</main></body></html>
"""
    (root / 'index.html').write_bytes(doc.encode())


def main():
    root = Path(__file__).resolve().parent
    records, systems, details, versions = [], [], [], []
    for key, label in [('previous','旧'), ('candidate','改修'), ('control','旧追加')]:
        trial = read(root, key)
        versions.append((label, trial['title'], trial['edge']))
        records.extend((label + str(i+1), r) for i,r in enumerate(trial['runs']))
        systems.extend(resource_rows(label, trial, read(root, key+'-system')))
        if key != 'control':
            inspection = read(root, key+'-inspect')
            assert inspection['sha256'] == trial['sha256']
            details.append((key, label, inspection))
    render(root, records, systems, details, versions)


if __name__ == '__main__':
    main()
