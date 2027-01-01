"""Read-only, same-origin bridge to a separately installed REAL CITY Kawasaki."""
from argparse import ArgumentParser
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import unquote, urlsplit
from shutil import copyfileobj
import os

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

def find_city():
    for root in [*BASE.parents[1:3], *(p/'outputs' for p in BASE.parents[2:4])]:
        for suffix in [KAWASAKI/KAWASAKI/'city', KAWASAKI/'city', Path('REAL-CITY-0.3.2-R/REAL-CITY-0.3.2-R/city'),Path('REAL-CITY-0.3.2-R/city')]:
            if (root/suffix/'app/main.js').is_file():
                return root/suffix
    return None

def routes(html, city):
    # Only the named game pages and the runtime paths in a recognized distribution.
    # No filesystem path is ever derived from an HTTP request.
    if html.suffix.lower() != '.html' or not html.is_file():
        raise ValueError('試遊版HTMLを指定してください。--html')
    if city is None or not all((city/f).is_file() for f in
                               ('index.html','app/main.js','app/keikyu-kawasaki.js','vendor/three.module.js')):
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

def main():
    parser=ArgumentParser(description='十勝 → 京急川崎駅　ローカル接続試験')
    parser.add_argument('--html',type=Path,default=TOKACHI)
    parser.add_argument('--city',type=Path)
    parser.add_argument('--port',type=int,default=8018)
    args=parser.parse_args()
    try:
        files=routes(args.html,args.city or find_city())
    except ValueError as e:
        parser.error(str(e))
    with Local(('127.0.0.1',args.port),Request) as server:
        server.files=files
        server.authority='127.0.0.1:'+str(server.server_port)
        print('http://'+server.authority+'/',flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass

if __name__=='__main__':
    main()
