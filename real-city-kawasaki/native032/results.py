"""Summarize actual Edge captures. Do not publish upstream assets or workstation paths."""
import json
import math
from pathlib import Path
from statistics import mean

HERE = Path(__file__).resolve().parent
WORK = HERE.parent / 'work'
TEST = WORK / 'native032/tests'
WALK = WORK / 'native031/walk032'


def read(path):
    return json.loads(path.read_text(encoding='utf-8-sig'))


def summary(tag):
    source = read(TEST / (tag+'.json'))
    assert not source['errors']
    out = {k: source[k] for k in ('browser', 'ms', 'n', 'requests')}
    assert source['n'] == 360
    for key, case in source['cases'].items():
        p, sensor, setup = case['perf'], case['monitor'], case['setup']
        assert len(p['times']) == 360 and setup['grade'] == 0 and setup['shading']
        assert 'RTX 4060' in setup['gpu']
        assert all(t > 0 for t in p['times'])
        chunks = [s.split(', ') for s in sensor['gpu'] if 'RTX 4060' in s]
        assert chunks
        out[key] = {
            'fps': round(1000 / mean(p['times']), 2),
            'low': round(1000 / mean(sorted(p['times'])[-4:]), 2),
            'p95ms': round(p['p95'], 1), 'maxMs': round(max(p['times']), 1),
            'over100': p['over100'], 'metres': round(p['move'], 2),
            'triangles': case['tri'], 'calls': case['calls'], 'passes': case['totals'],
            'renderMs': round(case['ms'], 2),
            'mainThreadBusyPct': round(sensor['mainThreadBusy'] * 100, 1),
            'gpuPct': round(mean(int(s[1]) for s in chunks), 1),
            'samples': len(chunks), 'maxGpuMiB': max(int(s[2]) for s in chunks),
            'heapMiB': round(sensor['post']['JSHeapUsedSize']/1048576),
            'freeSystemMiB': round(sensor['systemFree']/1048576),
            'buffer': setup['size'], 'pose': setup['pose']['pose']
        }
    return out


def collect():
    data = {'base': summary('paired031'), 'preview': summary('final032'), 'walk': {}}
    # The preliminary startup of the release overlapped another browser.
    # Keep these for traceability but never mix them into the matched comparison.
    data['earlierRuns'] = {key:summary(key) for key in ['before','release','paired032'] if (TEST/(key+'.json')).is_file()}
    data['loadingUI'] = {'base':read(TEST/'startup.json')['base'],
                         'onDemand':read(TEST/'startup.json')['preview'],
                         'precompiled':read(TEST/'startup-precompile.json')['preview']}
    for k in ('station', 'road', 'inside', 'wide', 'ride'):
        for field in ('buffer', 'pose'):
            assert data['base'][k][field] == data['preview'][k][field], (k, field)
    for route in ('jr', 'west', 'north', 'shuku'):
        log = read(WALK / (('' if route=='jr' else route+'-')+'report.json'))
        assert not log['errors'] and not log['external']
        data['walk'][route] = {k:log[k] for k in ('success','checks','distance','maxFrameMove','maxFrameHeight')}
    ui = read(TEST/'controls.json')
    assert not ui['errors']
    data['controls'] = {k:ui[k] for k in ('startupMs','wide','ride','lift','frames')}
    data['addresses'] = {k:v['address'] for k,v in ui['states'].items()}
    data['views'] = list(ui['states'])
    base = read(TEST/'before-world.json')
    legacy = read(TEST/'legacy-world.json')
    assert set(legacy['samples']) == set(base) and not legacy['failures']
    assert all(s['match'] for s in legacy['samples'].values())
    data['legacyPoseMaxM'] = max(s['delta']['metres'] for s in legacy['samples'].values())
    assert set(base) == set(read(HERE/'scenes.json'))
    for name in ('after','nambu'):
        shot = read(TEST/(name+'-world.json'))
        assert set(shot) == set(base)
        data[name+'PoseError'] = {k:max(math.dist(base[t][k],shot[t][k]) for t in base) for k in ['eye','axis']}
        assert all(base[t]['fov'] == shot[t]['fov'] for t in base)
    for key in base:
        for name in ('legacy','before','after','nambu'):
            assert (TEST/f'{name}-{key}.jpg').stat().st_size>10000
    (HERE/'results.json').write_text(json.dumps(data, ensure_ascii=False, indent=2)+'\n',encoding='utf8',newline='\n')
    for key in ['station','road','inside','wide','ride']:
        print(key, *[tuple(data[v][key][k] for k in ['fps','low','maxMs','triangles','calls']) for v in ['base','preview']])
    print('startup',data['base']['ms'],data['preview']['ms'])
    print('walk',[(key,v['success']) for key,v in data['walk'].items()])
    print('pose',data['afterPoseError'],data['nambuPoseError'])


if __name__ == '__main__':
    collect()
