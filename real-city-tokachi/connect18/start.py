"""Read-only, same-origin bridge to a separately installed REAL CITY Kawasaki."""
from argparse import ArgumentParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
from shutil import copyfileobj
import errno
import os
import subprocess
import sys
import webbrowser

BASE = Path(__file__).resolve().parent
TOKACHI = BASE.parent / 'REAL-CITY-TOKACHI-0.2.0.html'
KAWASAKI = Path('REAL-CITY-0.3.3-R2')
TYPES = {
    '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8',
    '.mjs':'text/javascript; charset=utf-8', '.css':'text/css; charset=utf-8',
    '.json':'application/json', '.webp':'image/webp', '.jpg':'image/jpeg',
    '.png':'image/png', '.svg':'image/svg+xml', '.glb':'model/gltf-binary',
    '.bin':'application/octet-stream', '.vrm':'application/octet-stream',
    '.hdr':'application/octet-stream', '.mp3':'audio/mpeg', '.mid':'audio/midi', '.ttf':'font/ttf'
}

def is_city(city):
    return city is not None and all((city/f).is_file() for f in
        ('index.html','app/main.js','app/keikyu-kawasaki.js','vendor/three.module.js'))

def find_city():
    # Allow for the extra outer directory added by "Extract All" on Windows.
    roots = [*BASE.parents[:3], *(p/'outputs' for p in BASE.parents[2:4])]
    for version in (KAWASAKI, Path('REAL-CITY-0.3.2-R')):
        for root in roots:
            for outer in (version, version.with_name(version.name+'-personal'),
                          version.with_name(version.name+'-Public')):
                for suffix in (outer/version/'city', outer/'city', outer/'kawasaki'):
                    if is_city(root/suffix):
                        return root/suffix
    return None

def routes(html, city):
    # Only the named game pages and the runtime paths in a recognized distribution.
    # No filesystem path is ever derived from an HTTP request.
    if html.suffix.lower() != '.html' or not html.is_file():
        raise ValueError('試遊版HTMLを指定してください。--html')
    if not is_city(city):
        raise ValueError('川崎版0.3.3-R2の city を指定してください。--city')
    city = city.resolve()
    files = {'/':html.resolve(), '/arrival':BASE/'arrival.html'}
    for folder, dirs, names in os.walk(city):
        parent = Path(folder)
        dirs[:] = [d for d in dirs if (parent!=city or d in ('vendor','app','photos','models','fonts'))
                   and not d.startswith('.') and not (parent/d).is_symlink() and
                   not getattr(parent/d, 'is_junction', lambda: False)()]
        for name in names:
            p = parent/name
            if name.startswith('.') or p.is_symlink() or p.resolve()!=p or p.suffix not in TYPES:
                continue
            if p.suffix=='.ttf' and p.relative_to(city).as_posix() not in ('fonts/jp.ttf','fonts/sc.ttf','fonts/kr.ttf'):
                continue
            if city/'fonts' in p.parents and p.suffix!='.ttf':
                continue
            if parent==city:
                if name not in ('index.html','city.css','views.css','favicon.svg') and p.suffix!='.glb':
                    continue
            elif p.suffix=='.html':
                continue
            files['/city/'+p.relative_to(city).as_posix()]=p
    if '/city/index.html' not in files or '/city/app/main.js' not in files:
        raise ValueError('川崎版の実体を確認してください。')
    return files

class Request(BaseHTTPRequestHandler):
    protocol_version='HTTP/1.1'

    def log_message(self, *args):
        pass

    def do_HEAD(self):
        self.do_GET(head=True)

    def do_GET(self, head=False):
        host=self.server.authority
        if (self.headers.get('Host')!=host or self.headers.get('Origin', 'http://'+host)!='http://'+host
                or self.headers.get('Sec-Fetch-Site','none') not in ('same-origin','none')):
            self.send_error(403)
            return
        url=urlsplit(self.path)
        path=self.server.files.get(unquote(url.path))
        if not path or url.scheme or url.netloc or path.resolve()!=path:
            self.send_error(404)
            return
        try:
            with path.open('rb') as f:
                self.send_response(200)
                self.send_header('Content-Length',str(os.fstat(f.fileno()).st_size))
                self.send_header('Content-Type',TYPES[path.suffix.lower()])
                self.send_header('Cross-Origin-Resource-Policy','same-origin')
                self.send_header('Content-Security-Policy',"frame-ancestors 'self'")
                self.send_header('X-Content-Type-Options','nosniff')
                self.send_header('Cache-Control','no-store' if path.suffix=='.html' else 'private, no-cache')
                self.end_headers()
                if not head:
                    copyfileobj(f,self.wfile)
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):
            return
        except FileNotFoundError:
            self.send_error(404)

class Local(ThreadingHTTPServer):
    request_queue_size=128
    allow_reuse_address = os.name != 'nt'

def local_server(port, launch):
    try:
        return Local(('127.0.0.1',port),Request)
    except OSError as error:
        if not launch or (error.errno != errno.EADDRINUSE and getattr(error,'winerror',None) != 10048):
            raise
        # Never open a browser on another process's port.
        return Local(('127.0.0.1',0),Request)

def open_game(url):
    if os.name == 'nt':
        for name in ('ProgramFiles(x86)', 'ProgramFiles', 'LOCALAPPDATA'):
            if not os.environ.get(name):
                continue
            edge = Path(os.environ[name])/'Microsoft/Edge/Application/msedge.exe'
            if edge.is_file():
                try:
                    subprocess.Popen([str(edge),url])
                    return
                except OSError:
                    continue
    webbrowser.open_new_tab(url)

def main():
    parser=ArgumentParser(description='十勝 → 京急川崎駅　ローカル接続試験')
    parser.add_argument('--html',type=Path,default=TOKACHI)
    parser.add_argument('--city',type=Path)
    parser.add_argument('--port',type=int,default=8019)
    parser.add_argument('--launch',action='store_true',help='ブラウザで搭乗口3から試遊を開始')
    parser.add_argument('--check',action='store_true',help='接続ファイルの検出のみ')
    args=parser.parse_args()
    city=args.city or find_city()
    if args.launch and not args.check and city is None:
        print('川崎版 0.3.3-R2 の ZIP を展開し、信頼できる city または kawasaki フォルダを指定してください。')
        try:
            folder=input('フォルダのフルパスを貼り付けて Enter → ').strip().strip('"')
        except (EOFError,KeyboardInterrupt):
            return
        if not folder:
            return
        city=Path(folder)
    try:
        files=routes(args.html,city)
    except ValueError as e:
        parser.error(str(e))
    if args.check:
        print('Ready',args.html.name,city.parent.name,len(files))
        return
    with local_server(args.port,args.launch) as server:
        server.files=files
        server.authority='127.0.0.1:'+str(server.server_port)
        url='http://'+server.authority+'/'+('#gate3=left' if args.launch else '')
        print(url,flush=True)
        if args.launch:
            print('川崎版',city,file=sys.stderr)
            print('搭乗口3で E → 搭乗橋を歩いて乗降口へ → 「移動する」',file=sys.stderr)
            print('試遊中はこの画面を開いたままにしてください。終了時は Ctrl+C を押します。',file=sys.stderr)
            print('ブラウザが開かない場合は上の URL を Edge で開いてください。',file=sys.stderr)
            open_game(url)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__=='__main__':
    main()
