"""Derive the offline asset inventory and cache version from a packaged website."""
import hashlib
import json
from pathlib import Path
import re
from site_files import ROOT, files


def refresh(root):
    inventory = sorted(path for path in files(root) if path.name not in
        {"sw.js", "sitemap.xml", "sitemap.txt", "robots.txt"} and not path.name.startswith("google"))
    urls = ["./" + path.as_posix().removesuffix("index.html") for path in inventory]
    worker = root / "sw.js"
    template = re.sub(r'const cacheName = .*?;\nconst urls = [^\n]*;',
                      'const cacheName = prefix + "VERSION";\nconst urls = ' + json.dumps(urls) + ';',
                      worker.read_text(), count=1)
    digest = hashlib.sha256(template.encode())
    for path in inventory:
        digest.update((root / path).read_bytes())
    worker.write_text(template.replace('"VERSION"', '"' + digest.hexdigest()[:16] + '"', 1))


if __name__ == "__main__":
    refresh(ROOT)
