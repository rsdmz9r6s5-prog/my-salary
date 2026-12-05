"""Serve current static files on a private loopback port, including after a Git pull."""
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit, unquote
import http.client
import mimetypes
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
PORT = 8765

class Preview(BaseHTTPRequestHandler):
    def do_HEAD(self):
        self.serve(False)

    def do_GET(self):
        self.serve(True)

    def serve(self, body):
        name = unquote(urlsplit(self.path).path).lstrip("/")
        if not name or name.endswith("/"):
            name += "index.html"
        path = (ROOT / name).resolve()
        if not path.is_relative_to(ROOT):
            self.send_error(404)
            return
        parts = path.relative_to(ROOT).parts
        page = len(parts) <= 2 and parts[-1] == "index.html" and not parts[0].startswith(".")
        asset = len(parts) == 2 and parts[0] in ("assets", "config") and path.suffix in (".js", ".css")
        if not ((page or asset) and path.is_file()):
            self.send_error(404)
            return
        data = path.read_bytes()
        self.send_response(200)
        self.send_header("Content-Type", (mimetypes.guess_type(path.name)[0] or "text/plain") + "; charset=utf-8")
        self.send_header("Content-Length", str(len(data)))
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Robots-Tag", "noindex, nofollow")
        self.send_header("X-My-Salary-Review", "3")
        self.end_headers()
        if body:
            self.wfile.write(data)

def running():
    conn = http.client.HTTPConnection("127.0.0.1", PORT, timeout=1)
    try:
        conn.request("HEAD", "/")
        response = conn.getresponse()
        if response.getheader("X-My-Salary-Review") != "3":
            raise RuntimeError("8765 포트를 다른 서버가 사용합니다. 기존 서버를 종료하고 다시 실행하세요.")
        return response.status == 200
    except ConnectionRefusedError:
        return False
    finally:
        conn.close()

if __name__ == "__main__":
    if "--serve" in sys.argv:
        ThreadingHTTPServer(("127.0.0.1", PORT), Preview).serve_forever()
    elif not running():
        proc = subprocess.Popen([sys.executable, __file__, "--serve"], start_new_session=True,
                    stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        for _ in range(50):
            if running():
                break
            if proc.poll() is not None:
                raise SystemExit("검수 서버 시작 실패")
            time.sleep(0.1)
        else:
            raise SystemExit("검수 서버 응답 없음")
