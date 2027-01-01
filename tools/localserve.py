"""Process-local static file server for the render tools.

A long-running `python -m http.server` can be reaped between tool calls in sandboxed
sessions, so every render tool spins up its own short-lived server on an ephemeral
port inside the same Python process and rewrites the chcfg URL host/port to it.
"""
import functools
import http.server
import os
import threading

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
_ORIGIN = "http://127.0.0.1:8123"


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):  # noqa: D401
        pass

    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()


class _Server(http.server.ThreadingHTTPServer):
    daemon_threads = True
    allow_reuse_address = True


def start(root=ROOT):
    """Start a server on 127.0.0.1:<ephemeral>. Returns (server, origin)."""
    handler = functools.partial(_QuietHandler, directory=root)
    srv = _Server(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    t = threading.Thread(target=srv.serve_forever, daemon=True)
    t.start()
    return srv, "http://127.0.0.1:%d" % port


def rewrite(url, origin):
    return url.replace(_ORIGIN, origin) if _ORIGIN in url else url
