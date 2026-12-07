"""Produce a self-contained mobile review file; only allowlisted route names leave each frame."""
from base64 import b64encode
from hashlib import sha256
from html import escape
from html.parser import HTMLParser
import json
import mimetypes
from pathlib import Path
import re
import sys
from urllib.parse import urljoin, urlsplit
from site_files import BASE, ROOT, ROUTES, public_path

def script_hash(code):
    return "'sha256-" + b64encode(sha256(code.encode()).digest()).decode() + "'"

def js_data(obj):
    return json.dumps(obj, ensure_ascii=False).replace("<",r"\u003c")

def resource_url(route, href):
    absolute = urljoin(BASE + route, href)
    if not absolute.startswith(BASE):
        return None
    path = (ROOT / urlsplit(absolute[len(BASE):]).path).resolve()
    if not path.is_relative_to(ROOT) or not public_path(path.relative_to(ROOT)) or not path.is_file():
        return None
    return path

def as_data(path):
    return 'data:'+ (mimetypes.guess_type(path.name)[0] or 'application/octet-stream') + ';base64,' + b64encode(path.read_bytes()).decode()

class Tags(HTMLParser):
    def __init__(self, text):
        super().__init__(convert_charrefs=False)
        self.open_tags = []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        self.open_tags.append((tag, dict(attrs), self.get_starttag_text()))

def convert(route):
    page = ROOT / route / "index.html"
    text = page.read_text()
    text = re.sub(r'<html\b', '<html data-review-route="'+route+'"', text, count=1, flags=re.I)
    text = re.sub(r'<link\b[^>]+rel=["\']manifest["\'][^>]*>', '', text, flags=re.I)
    end_scripts = []
    prefixes = []
    if route == "portfolio/" and (page.parent/"quotes.json").exists():
        quotes = json.loads((page.parent/"quotes.json").read_text())
        prefixes.append("window.MY_REVIEW_QUOTES = "+js_data(quotes)+";")
    nav = """
document.addEventListener('click', event => {
  const link = event.target.closest('a[href]');
  if (!link || link.hasAttribute('download')) return;
  const href = link.getAttribute('href');
  if (href.startsWith('#') && !link.hasAttribute('data-page')) {
    event.preventDefault();
    document.getElementById(href.slice(1))?.scrollIntoView(); return;
  }
  const base='https://rsdmz9r6s5-prog.github.io/my-salary/';
  const url=new URL(href,base+document.documentElement.dataset.reviewRoute);
  if (link.hasAttribute('data-page') || url.href.startsWith(base)) {
    const page=link.dataset.page ?? url.pathname.slice('/my-salary/'.length).replace(/index\\.html$/,'');
    event.preventDefault();
    parent.postMessage({page,anchor:url.hash.slice(1)}, '*');
  }
},true);
"""
    for tag, attrs, opening in Tags(text).open_tags:
        if tag=="script" and attrs.get("src"):
            path = resource_url(route,attrs["src"])
            if not path:
                raise ValueError(f"External or missing script: {route}{attrs['src']}")
            code = path.read_text()
            if re.search("</script",code,re.I):
                raise ValueError(f"Script end marker in {path.name}")
            embedded = "<script>"+code+"</script>"
            if "defer" in attrs or "async" in attrs:
                end_scripts.append(embedded)
                embedded=""
            text = text.replace(opening+"</script>", embedded, 1)
        elif tag=="link" and attrs.get("rel")=="stylesheet":
            path=resource_url(route,attrs["href"])
            if not path:
                raise ValueError("Stylesheet must be local: "+attrs["href"])
            css=path.read_text()
            def embed(match):
                href=match[1].strip("'\x22 ")
                if href.startswith("data:"):
                    return match[0]
                asset=(path.parent/href).resolve()
                return "url("+as_data(asset)+")" if asset.is_relative_to(ROOT) and asset.is_file() else match[0]
            css=re.sub(r'url\(([^)]+)\)',embed,css)
            text=text.replace(opening,"<style>"+css+"</style>",1)
        elif tag=="a" and attrs.get("href"):
            href=attrs["href"]
            if not href.startswith("#") and not urlsplit(href).scheme:
                key=urlsplit(urljoin(BASE+route,href)).path.removeprefix("/my-salary/").removesuffix("index.html")
                text=text.replace(opening, opening.replace("<a ", '<a data-page="'+escape(key,quote=True)+'" ',1),1)
        elif tag in ("img","link"):
            name="src" if tag=="img" else "href"
            if tag=="link" and "icon" not in (attrs.get("rel") or ""):
                continue
            if attrs.get(name) and (path:=resource_url(route,attrs[name])):
                text=text.replace(opening,opening.replace(attrs[name],as_data(path)),1)
    text=text.replace("</head>","".join("<script>"+code+"</script>" for code in prefixes)+"</head>",1)
    text=text.replace("</body>","".join(end_scripts)+"<script>"+nav+"</script></body>",1)
    hashes=[script_hash(match[1]) for match in re.finditer(r'<script(?:\s[^>]*)?>(.*?)</script>',text,re.I|re.S)]
    return re.sub(r'<meta\b[^>]*http-equiv=["\']Content-Security-Policy["\'][^>]*>',lambda _: '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src '+ " ".join(dict.fromkeys(hashes)) +"; style-src 'unsafe-inline'; img-src data:; font-src data:; connect-src 'none'; form-action 'none'; object-src 'none'; base-uri 'none'\x22>",text,count=1,flags=re.I)

pages={route+"/" if route else "":convert(route+"/" if route else "") for route in ROUTES}
controller=r"""
const pages=JSON.parse(document.querySelector('#pages').textContent);
const frame=document.querySelector('iframe');
const route=()=>Object.hasOwn(pages,location.hash.slice(1)) ? location.hash.slice(1) : '';
let anchor='';
function show(){ frame.srcdoc=pages[route()]; }
frame.addEventListener('load',()=>{if (anchor) frame.contentDocument?.getElementById(anchor)?.scrollIntoView();anchor='';});
addEventListener('message',event=>{
  if (event.source!==frame.contentWindow || typeof event.data?.page!=='string' || !Object.hasOwn(pages,event.data.page)) return;
  anchor=/^[a-zA-Z][\w-]{0,50}$/.test(event.data.anchor||'') ? event.data.anchor : '';
  if (route()===event.data.page) show(); else location.hash=event.data.page;
});
addEventListener('hashchange',show);
show();
"""
Path(sys.argv[1]).write_text('''<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>MY UNIVERSE 1.0 · 오프라인 검수</title><style>html,body,iframe{display:block;border:0;margin:0;width:100%;height:100%}</style></head><body><iframe title="MY UNIVERSE 생활관리"></iframe><noscript>브라우저에서 자바스크립트를 켜 주세요.</noscript><script type="application/json" id="pages">'''+js_data(pages)+'</script><script>'+controller+'</script></body></html>')
