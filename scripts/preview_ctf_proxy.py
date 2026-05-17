#!/usr/bin/env python3
"""Reverse proxy that forwards to the SQLab CTF Vulnerable Bank container (host port 8088)."""
import http.server, http.client, socketserver, sys

TARGET_HOST = "localhost"
TARGET_PORT = 8088
LISTEN_PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 5181


class Proxy(http.server.BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def _proxy(self, method):
        body = None
        length = self.headers.get("Content-Length")
        if length:
            body = self.rfile.read(int(length))
        conn = http.client.HTTPConnection(TARGET_HOST, TARGET_PORT, timeout=15)
        headers = {k: v for k, v in self.headers.items() if k.lower() != "host"}
        try:
            conn.request(method, self.path, body=body, headers=headers)
            resp = conn.getresponse()
            data = resp.read()
            self.send_response(resp.status)
            for k, v in resp.getheaders():
                if k.lower() in ("transfer-encoding", "connection", "content-length"):
                    continue
                self.send_header(k, v)
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
        finally:
            conn.close()

    def do_GET(self):    self._proxy("GET")
    def do_POST(self):   self._proxy("POST")
    def log_message(self, *_): pass


class Reusable(socketserver.ThreadingMixIn, http.server.HTTPServer):
    allow_reuse_address = True
    daemon_threads = True


with Reusable(("0.0.0.0", LISTEN_PORT), Proxy) as srv:
    print(f"ctf-bank proxy: http://0.0.0.0:{LISTEN_PORT} -> http://{TARGET_HOST}:{TARGET_PORT}", flush=True)
    srv.serve_forever()
