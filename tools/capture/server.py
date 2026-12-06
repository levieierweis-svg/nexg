#!/usr/bin/env python3
"""Local helper for re-rendering the build viewer frames. Serves the project and saves POSTed images.
Run:  python3 tools/capture/server.py   then open http://localhost:8766/tools/capture/capture.html"""
import http.server, os, re, sys
ROOT = os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
OUT = os.path.join(ROOT, 'assets')
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def do_POST(self):
        m = re.match(r'^/save/([\w.-]+\.(webp|json))$', self.path)
        if not m: self.send_error(400); return
        data = self.rfile.read(int(self.headers['Content-Length']))
        with open(os.path.join(OUT, m.group(1)), 'wb') as f: f.write(data)
        self.send_response(200); self.end_headers(); self.wfile.write(b'ok')
    def log_message(self, *a): pass
http.server.ThreadingHTTPServer(('127.0.0.1', int(sys.argv[1]) if len(sys.argv) > 1 else 8766), H).serve_forever()
