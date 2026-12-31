"""Stage the personal Kawasaki 0.3.2 preview using the previous release's verified packer."""
from importlib.util import module_from_spec, spec_from_file_location
from pathlib import Path
import re

here = Path(__file__).resolve().parent
old = here.parent / 'native031'
work = here.parent / 'work/native032'


def bundle():
    spec = spec_from_file_location('kawasaki_personal_package', old / 'package.py')
    p = module_from_spec(spec)
    spec.loader.exec_module(p)
    p.BASE = work / 'kit'
    p.FUSED = work / 'fused'
    p.LABEL = 'REAL-CITY-0.3.2'
    p.ZIP_NAME = p.LABEL + '-personal.zip'
    p.BASE.mkdir(parents=True, exist_ok=True)
    html = (p.FUSED / 'index.html').read_text(encoding='utf8')
    p.require('REAL CITY 0.3.2' in html and 'id="rc-atlas"' in html, 'Build native032 first')
    for name in ['serve.py', p.WIN, p.MAC, 'README.txt', 'CREDITS.txt', 'SOURCES.md']:
        text = (old / name).read_text(encoding='utf-8-sig').replace('0.3.1', '0.3.2')
        if name == 'README.txt':
            text = text.replace('Native Engine & Urban Fusion', 'REAL CITY　川崎')
            text = text.replace('■ 操作', '''■ 視点と広域地図
  1 ／ 2             広域俯瞰 ／ 地区俯瞰
  3 ／ 4             地上 ／ 追従
  5 ／ 6             運転席 ／ 自由カメラ
  U                  広域地図を開く・閉じる
  俯瞰ではドラッグで移動、右ドラッグで旋回、ホイールで高度を調整します。
  自由カメラは WASD で移動、Q で下降、E で上昇、Shift で加速します。
  運転席では W で加速、S で減速、A・D で操舵、Space でブレーキをかけます。
  現在地の町名は約20m間隔の格子を使った概算です。境界付近では隣接する
  町名が表示される場合があります。

■ 操作''')
        if name == 'SOURCES.md':
            # Preserve paths relative to the developer checkout instead of pointing into kit/.
            def dev_link(m):
                rel = (old / m.group(2)).resolve().relative_to(here.parent).as_posix()
                return m.group(1) + '（開発ツリー `' + rel + '`）'
            text = re.sub(r'\[([^\]]+)\]\(((?!https?://)[^)]+)\)', dev_link, text)
            text = text.replace('work/native031/', 'work/native031/・work/native032/')
            text += '\n0.3.2 は既存の川崎版の素材・原版を引き継ぎ、開発ツリー `native032/assemble.py` で組み立てる。素材の利用範囲は従来と同じく個人試遊に限る。\n'
        (p.BASE / name).write_text(text, encoding='utf8', newline='\n')
    p.package(work)


if __name__ == '__main__':
    bundle()
