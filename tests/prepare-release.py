"""Prepare a local production candidate. Does not publish, commit or change branches."""
import argparse
from pathlib import Path
import shutil
import xml.etree.ElementTree as ET

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path, help="new directory outside the checkout")
out = parser.parse_args().output.resolve()
if out.is_relative_to(root) or out.exists():
    parser.error("use a new output directory outside the repository")
base = "https://rsdmz9r6s5-prog.github.io/my-salary/"
out.mkdir(parents=True)
for loc in ET.parse(root/"sitemap.xml").findall(".//{*}loc"):
    if not loc.text.startswith(base):
        raise ValueError(loc.text)
    relative = Path(loc.text[len(base):])/"index.html"
    page = (root/relative).read_text()
    tag = '<meta name="robots" content="noindex,nofollow">'
    assert page.count(tag) + page.count('<meta name="robots" content="index,follow">') == 1
    target = out/relative
    target.parent.mkdir(parents=True,exist_ok=True)
    target.write_text(page.replace(tag,'<meta name="robots" content="index,follow">'))
for directory in ("assets","config"):
    shutil.copytree(root/directory,out/directory)
shutil.copy2(root/"sitemap.xml",out)

# Keep the text sitemap synchronized with the canonical XML sitemap.
(out/"sitemap.txt").write_text("\n".join(loc.text for loc in ET.parse(root/"sitemap.xml").findall(".//{*}loc"))+"\n", encoding="utf-8")
