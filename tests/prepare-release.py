"""Create a local release candidate. Preview sources and GitHub Pages stay unchanged."""
import argparse
from pathlib import Path
import re
import shutil
from site_files import ROOT, ROUTES, files

parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path, help="new directory outside the checkout")
parser.add_argument("--preview", action="store_true", help="keep preview pages out of search")
args = parser.parse_args()
out = args.output.resolve()
if out.is_relative_to(ROOT) or out.exists():
    parser.error("use a new output directory outside the repository")
out.mkdir(parents=True)
for relative in files():
    source, target = ROOT/relative, out/relative
    target.parent.mkdir(parents=True, exist_ok=True)
    if relative.name == "index.html" and not args.preview:
        text = source.read_text()
        text, count = re.subn(r'(<meta\s+name="robots"\s+content=")noindex,nofollow(")',r'\1index,follow\2',text)
        if count != 1:
            raise ValueError(f"Unexpected review robots policy in {relative}")
        target.write_text(text)
    else:
        shutil.copy2(source,target)
for route in ROUTES:
    assert (out/route/"index.html").is_file(), route

from offline_cache import refresh
refresh(out)
