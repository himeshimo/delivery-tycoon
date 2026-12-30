"""Read-only preview of REAL CITY on IPv4 loopback only. No uploads, no CGI."""
import http.server, pathlib, os
base=pathlib.Path(__file__).resolve().parent
os.chdir(base)
class Preview(http.server.SimpleHTTPRequestHandler):
    def do_GET(self):
        if self.path=='/':
            self.send_response(302)
            self.send_header('Location','/start.html')
            self.end_headers()
            return
        return super().do_GET()
    def send_head(self):
        p=pathlib.Path(self.translate_path(self.path)).resolve()
        if base not in p.parents or p.is_dir() or p.relative_to(base).parts[0]=='work':
            self.send_error(404)
            return None
        return super().send_head()
    def end_headers(self):
        self.send_header('Cache-Control','no-store')
        super().end_headers()
print('REAL CITY  http://127.0.0.1:5317/  終了は Ctrl+C',flush=True)
http.server.ThreadingHTTPServer(('127.0.0.1',5317),Preview).serve_forever()
