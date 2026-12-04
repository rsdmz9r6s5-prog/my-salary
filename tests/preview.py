"""Start a loopback-only review server in Codespaces, serving only app files."""
from pathlib import Path
import http.client
import shutil
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]
port = 8765
conn = http.client.HTTPConnection("127.0.0.1", port, timeout=2)
try:
    conn.request("HEAD", "/")
    if conn.getresponse().status == 200:
        sys.exit(0)
except OSError:
    pass
finally:
    conn.close()

directory = Path(tempfile.mkdtemp(prefix="my-salary-review-"))
for page in ROOT.glob("**/index.html"):
    target = directory / page.relative_to(ROOT)
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(page, target)
for name in ("assets", "config"):
    shutil.copytree(ROOT / name, directory / name)
subprocess.Popen([sys.executable, "-m", "http.server", str(port), "--bind", "127.0.0.1",
                  "--directory", str(directory)], start_new_session=True,
                 stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
