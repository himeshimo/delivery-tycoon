"""Recreate north-up comparison sheets from GSI's 2019 orthophoto XYZ grid.

Use Python 3.10+ and FFmpeg. No game runtime dependency. See docs/aerial.md.
"""
import argparse
import json
import math
import subprocess
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SOURCE = 'https://maps.gsi.go.jp/xyz/nendophoto2019'
PIXELS = 256 * 2**18
SITES = [
    # Japanese caption, local easting, local northing, number of source pixels
    ('登戸駅前', 131, 516, 384),
    ('向ヶ丘遊園駅前', -349, 136, 384),
    ('船島踏切', 435, 271, 256),
    ('登戸駅北側の立体交差', 126, 574, 256),
    ('坂道のある住宅街', 531, -699, 320),
    ('ライフ向ヶ丘遊園店付近', -375, 44, 256),
]

def local(x, y):
    lon = x / PIXELS * 360 - 180
    lat = math.degrees(math.atan(math.sinh(math.pi * (1 - 2 * y / PIXELS))))
    return (lon - 139.5685) * 90596, (lat - 35.616) * 110950

def window(label, east, north, n):
    lon = 139.5685 + east / 90596
    lat = 35.616 + north / 110950
    col = round((lon + 180) / 360 * PIXELS)
    row = round((1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2 * PIXELS)
    i, j = col - n // 2, row - n // 2
    west, top = local(i, j)
    right, bottom = local(i+n, j+n)
    x, y = local(col, row)
    mapurl = f'https://maps.gsi.go.jp/#18/{35.616+y/110950:.7f}/{139.5685+x/90596:.7f}/&base=std&ls=std%7Cnendophoto2019&disp=11'
    rect = [label, round(x, 4), round(y, 4), round(right-west, 4), round(top-bottom, 4), mapurl, '2019年6月～11月']
    return rect, i, j, n

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--cache', type=Path, default=ROOT/'work'/'aerial')
    parser.add_argument('--online', action='store_true', help='Fetch missing 2019 tiles only')
    parser.add_argument('--out', type=Path, help='Write six JPEGs and aerial.json here. Otherwise just check the view bounds.')
    opts = parser.parse_args()
    views = [window(*site) for site in SITES]
    metadata = [v[0] for v in views]
    if not opts.out:
        if json.loads((ROOT/'tools'/'aerial.json').read_bytes()) != metadata:
            raise ValueError('Geographic bounds differ from packaged references')
        print('Verified six view bounds.')
        return
    opts.cache.mkdir(exist_ok=True, parents=True)
    opts.out.mkdir(exist_ok=True, parents=True)
    for k, (rect, i, j, n) in enumerate(views, 1):
        print(k, *rect, flush=True)
        cmd = ['ffmpeg', '-nostdin', '-hide_banner', '-loglevel', 'error', '-n']
        layout = []
        for ty in range(j//256, (j+n-1)//256+1):
            for tx in range(i//256, (i+n-1)//256+1):
                url = f'{SOURCE}/18/{tx}/{ty}.png'
                p = opts.cache/f'nendophoto2019_18_{tx}_{ty}.png'
                if opts.online and not p.exists():
                    with urllib.request.urlopen(url, timeout=60) as res:
                        b = res.read()
                    if b[:8] != bytes.fromhex('89504e470d0a1a0a') or b[16:24] != bytes.fromhex('0000010000000100'):
                        raise ValueError(f'Invalid 256 × 256 PNG at {url}')
                    p.write_bytes(b)
                print(url)
                cmd.extend(['-i', str(p)])
                layout.append(f'{(tx-i//256)*256}_{(ty-j//256)*256}')
        # Assemble the native Z18 grid, preserving all original pixel positions.
        m = len(layout)
        stack = f'xstack=inputs={m}:layout={"|".join(layout)},' if m > 1 else ''
        filt = stack + f'crop={n}:{n}:{i%256}:{j%256}:exact=1,format=yuvj444p'
        subprocess.run(cmd+['-filter_complex', filt, '-frames:v', '1', '-q:v', '1', str(opts.out/f'{k}.jpg')], check=True)
    with (opts.out/'aerial.json').open('x', encoding='utf8') as f:
        json.dump(metadata, f, ensure_ascii=False, indent=2)

if __name__ == '__main__':
    main()
