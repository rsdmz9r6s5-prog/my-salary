"""Runtime file inventory shared by the local preview and release packager."""
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://rsdmz9r6s5-prog.github.io/my-salary/"
ROOMS = ("finance", "productivity", "journal", "settings")
SALARY = ("salary-home", "salary", "salary-compare", "hourly-pay", "tax", "net-pay",
          "insurance", "tax-checklist", "pay-tools", "retirement", "convert", "payroll",
          "benefits", "credits", "work")
MODULES = ("budget", "pay", "portfolio", "routine", "focus", "d-day", "moment")
ROUTES = ("", *ROOMS, *SALARY, *MODULES)
EXTENSIONS = {".html", ".js", ".css", ".json", ".svg", ".png", ".ico",
              ".webmanifest", ".woff2", ".webp", ".jpg", ".jpeg", ".xml", ".txt"}

def public_path(relative):
    parts = relative.parts
    if not parts or relative.suffix not in EXTENSIONS or any(p.startswith(".") for p in parts):
        return False
    if len(parts) == 1:
        return relative.name in {"index.html", "sw.js", "manifest.json", "manifest.webmanifest",
            "robots.txt", "sitemap.txt", "sitemap.xml", "google6ba7077b30162a20.html"} or (
            relative.suffix in {".svg", ".png", ".ico"} and relative.stem.startswith(("icon", "favicon")))
    if parts[0] in ("assets", "config", "icons"):
        return True
    return parts[0] in ROUTES and (relative.suffix != ".html" or relative.name in
        {"index.html","privacy.html","terms.html","install.html"})

def files(root=ROOT):
    for directory in (".", "assets", "config", "icons", *ROOMS, *SALARY, *MODULES):
        source = root / directory
        if not source.is_dir():
            continue
        for path in (source.iterdir() if directory == "." else source.rglob("*")):
            relative = path.relative_to(root)
            if not path.is_symlink() and path.is_file() and public_path(relative):
                yield relative
