#!/usr/bin/env python3
"""Local preview server that never lets the browser cache, so edits show on refresh.
Run from anywhere:  python3 tools/serve.py  → http://localhost:8765"""
import http.server, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def end_headers(self):
        self.send_header('Cache-Control', 'no-store, max-age=0')
        super().end_headers()
    def log_message(self, *a): pass
port = int(sys.argv[1]) if len(sys.argv) > 1 else 8765
print(f'Serving {ROOT} at http://localhost:{port}', flush=True)
http.server.ThreadingHTTPServer(('', port), H).serve_forever()
