"""REAL CITY local preview. Python 3.9+, standard library only."""
import sys, os, json, pathlib, webbrowser, tempfile, hashlib, socket
import http.server, threading, urllib.parse, http.client, argparse, platform

ROOT = pathlib.Path(__file__).resolve().parent
DATA = ROOT / 'data'
ALLOWED = {'osm.json': 'roads', 'dem.json': 'heights', 'plateau.json': 'buildings'}
LOCK = threading.Lock()

def check():
    if sys.version_info < (3, 9):
        raise RuntimeError("Python 3.9 or later is required")
    # Git migration retained the authored files, but retired ORIGINAL.sha256.
    # Check the versioned asset list, including the station equipment modules.
    from tools.protect24 import verify
    verify()
    for name in ['index.html','app.js','city.js','screen.css','scenery.js','railway.js','stations.js','station-art.js','integrity.js','road-atlas.js','pavement.js','signage.js','storefronts.js','streets.js','architecture.js','landscape.js','tools/prepare.js',
                 'tools/roads-route.js','vendor/three.min.js','urban/surface.js','urban/grove.js','urban/sky.js','urban/blocks.js','urban/people.js','urban/traffic.js','urban/library.js','engine/district03.js','engine/atlas03.js','engine/link03.js','engine/trips03.js','engine/stream03.js','engine/region-data.js','engine/rail03.js','engine/rail03-data.js','engine/verge03.js','engine/shops03.js','engine/track03.js']:
        if not (ROOT / name).is_file():
            raise RuntimeError("Missing file: "+name)

class PreviewServer(http.server.ThreadingHTTPServer):
    # Windows permits a second SO_REUSEADDR listener to take the same address.
    allow_reuse_address = os.name != 'nt'
    request_queue_size = 32

    def server_bind(self):
        if os.name == 'nt':
            self.socket.setsockopt(socket.SOL_SOCKET, socket.SO_EXCLUSIVEADDRUSE, 1)
        super().server_bind()

class Local(http.server.SimpleHTTPRequestHandler):
    def __init__(self,*args,**kw):
        super().__init__(*args,directory=str(ROOT),**kw)

    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        self.send_header('X-Content-Type-Options','nosniff')
        self.send_header('X-Frame-Options','DENY')
        self.send_header('Cross-Origin-Resource-Policy','same-origin')
        super().end_headers()

    def guess_type(self, path):
        if path.endswith('.js'):
            return 'text/javascript; charset=utf-8'
        if path.endswith('.css'):
            return 'text/css; charset=utf-8'
        if path.endswith('.json'):
            return 'application/json'
        if path.endswith(('.md', '.txt')):
            return 'text/plain; charset=utf-8'
        return super().guess_type(path)

    def send_head(self):
        if self.headers.get('Host') != self.server.authority:
            self.send_error(403)
            return
        if urllib.parse.urlsplit(self.path).path == '/':
            self.path='/index.html'
        path=pathlib.Path(self.translate_path(self.path)).resolve()
        if (ROOT not in path.parents or not path.is_file()
                or path.relative_to(ROOT).parts[0] in {'sources','work','node_modules'}
                or path.suffix not in {'.html','.js','.txt','.css','.md','.json','.jpg'}):
            self.send_error(404)
            return
        return super().send_head()

    def do_POST(self):
        # Only same-origin saves under three fixed names. No proxy, no general file API.
        if (self.headers.get('Host')!=self.server.authority or
            self.headers.get('Origin')!='http://'+self.server.authority or
            self.headers.get('X-Real-City')!='cache-1' or
            self.path not in ['/data/'+n for n in ALLOWED]):
            return self.send_error(403)
        name=self.path[6:]
        try:
            n=int(self.headers.get('Content-Length','0'))
            if n<2 or n>48*1024*1024:
                return self.send_error(413)
            self.connection.settimeout(30)
            raw=self.rfile.read(n)
            obj=json.loads(raw)
            if not isinstance(obj,dict) or not isinstance(obj.get(ALLOWED[name]),list) or not obj[ALLOWED[name]]:
                return self.send_error(400)
            with LOCK:
                DATA.mkdir(exist_ok=True)
                if DATA.resolve().parent!=ROOT:
                    return self.send_error(403)
                dest=DATA/name
                if dest.exists():
                    return self.send_error(409)
                with tempfile.NamedTemporaryFile(dir=DATA,delete=False) as f:
                    f.write(raw)
                os.replace(f.name,dest)
            self.send_response(201)
            self.send_header('Content-Length','0')
            self.end_headers()
        except (ValueError, TypeError):
            self.send_error(400)
        except OSError as exc:
            print(exc)
            self.send_error(500)

def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('--no-open',action='store_true')
    parser.add_argument('--check',action='store_true')
    parser.add_argument('--port',type=int,default=5323)
    args=parser.parse_args()
    print('Project:',ROOT, '\nOS:',platform.system(),platform.release(),platform.machine(),'\nPython:',sys.version.split()[0],sys.executable,flush=True)
    check()
    if args.check:
        print('Project files present. Server not started.')
        for name, key in ALLOWED.items():
            f = DATA / name
            if not f.is_file():
                print('Local layer missing:', name)
                continue
            rows = json.loads(f.read_text(encoding='utf-8'))[key]
            if not rows:
                raise ValueError('Empty layer: ' + name)
            print(name, len(rows), key, f.stat().st_size, 'bytes')
        return
    try:
        server=PreviewServer(('127.0.0.1',args.port),Local)
    except OSError as err:
        print('Preferred port unavailable:',err)
        server=PreviewServer(('127.0.0.1',0),Local)
    with server:
        server.authority='127.0.0.1:'+str(server.server_port)
        url='http://'+server.authority+'/'
        print('REAL CITY  '+url+'  |  Stop: Ctrl+C',flush=True)
        def validate_startup():
            try:
                for path in ['/', '/vendor/three.min.js', '/app.js', '/city.js']:
                    con=http.client.HTTPConnection('127.0.0.1',server.server_port,timeout=8)
                    try:
                        con.request('GET',path)
                        res=con.getresponse()
                        if res.status!=200 or not res.read():
                            print('Local preview check failed:',path,res.status,flush=True)
                            return
                    finally:
                        con.close()
                print('Local HTTP check passed. Check the map in your browser.',flush=True)
                if not args.no_open:
                    webbrowser.open_new_tab(url)
            except OSError as err:
                print('Could not verify local HTTP:',err,flush=True)
        threading.Thread(target=validate_startup,daemon=True).start()
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass
if __name__=='__main__':
    main()
