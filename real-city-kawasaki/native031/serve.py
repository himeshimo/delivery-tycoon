"""Loopback only. Keep mutable saves and user profiles out of the package."""
import sys, os, threading, webbrowser, argparse, functools
from pathlib import Path
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
class Handler(SimpleHTTPRequestHandler):
    protocol_version='HTTP/1.1'
    def end_headers(self):
        self.send_header("Cache-Control", "no-cache")
        self.send_header("X-Content-Type-Options", "nosniff")
        super().end_headers()
    extensions_map={**SimpleHTTPRequestHandler.extensions_map,'.js':'text/javascript','.mjs':'text/javascript','.wasm':'application/wasm','.glb':'model/gltf-binary','.webp':'image/webp'}
    def log_message(self,fmt,*args):
        if not args or str(args[1:2]).find('404')>=0: super().log_message(fmt,*args)
    def list_directory(self,path): return self.send_error(404)
if __name__=='__main__':
    p=argparse.ArgumentParser()
    p.add_argument('--root',type=Path,default=Path(__file__).resolve().parent/'city')
    p.add_argument('--port',type=int,default=0)
    p.add_argument('--no-open',action='store_true')
    a=p.parse_args()
    if not (a.root/'index.html').is_file():sys.exit("Missing city/index.html")
    with ThreadingHTTPServer(('127.0.0.1',a.port),functools.partial(Handler,directory=str(a.root.resolve()))) as httpd:
        url='http://127.0.0.1:%s/'%httpd.server_port
        print("REAL CITY  /  Ctrl+C to stop   "+url,flush=True)
        if not a.no_open:threading.Timer(.4,webbrowser.open,args=(url,)).start()
        try:httpd.serve_forever()
        except KeyboardInterrupt:pass
