"""Build one offline review file from the same HTML, CSS and JS as the branch."""
import base64
import hashlib
import json
from pathlib import Path
import re
import sys
from urllib.parse import urljoin, urlsplit

root = Path(__file__).resolve().parents[1]
pages = {}
route_links = """
document.addEventListener('click', event => {
  const anchor = event.target.closest('a[href^="#"]:not([data-page])');
  if (anchor) { event.preventDefault(); document.getElementById(anchor.hash.slice(1))?.scrollIntoView(); return; }
  const link = event.target.closest('a[data-page]');
  if (link) {
    event.preventDefault();
    parent.postMessage({page:link.dataset.page}, '*');
  }
});
"""
def digest(code):
    return "'sha256-" + base64.b64encode(hashlib.sha256(code.encode()).digest()).decode() + "'"

for page in [root/"index.html", *sorted(root.glob("*/index.html"))]:
    route = str(page.relative_to(root)).removesuffix("index.html")
    page_text = page.read_text()
    hashes = [digest(route_links)]
    def inline_script(match):
        code = (page.parent/match[1]).read_text()
        hashes.append(digest(code))
        return "<script>" + code + "</script>"
    page_text = re.sub(r'<script src="([^"]+)"></script>', inline_script, page_text)
    page_text = re.sub(r'<link rel="stylesheet" href="([^"]+)">',lambda m:'<style>'+(page.parent/m[1]).read_text()+'</style>',page_text)
    def internal_link(match):
        href = match[1]
        if href.startswith("#") or urlsplit(href).scheme:
            return match[0]
        path = urljoin("/" + route, href).lstrip("/")
        return '<a href="#" data-page="'+path+'">'
    page_text = re.sub(r'<a href="([^"]+)">',internal_link,page_text)
    page_text = re.sub(r"script-src [^;]+;", "script-src "+" ".join(hashes)+";",page_text)
    page_text = re.sub(r"connect-src [^;]+;", "connect-src 'none';", page_text)
    page_text = re.sub(r"img-src [^;]+;", "img-src 'self' data:;", page_text)
    pages[route] = page_text.replace("</body>","<script>"+route_links+"</script></body>")
# Only the page identifier crosses the frame boundary. Payroll values stay in the child.
data = json.dumps(pages,ensure_ascii=False).replace("<",r"\u003c")
controller = """
const pages = JSON.parse(document.getElementById('pages').textContent);
const frame = document.querySelector('iframe');
function openPage() {
  const route = location.hash.slice(1);
  frame.srcdoc = pages[Object.hasOwn(pages,route) ? route : ''];
}
addEventListener('message',event=>{
  if (event.source !== frame.contentWindow || !Object.hasOwn(pages,event.data?.page)) return;
  location.hash = event.data.page;
});
addEventListener('hashchange',openPage);
openPage();
"""
target = Path(sys.argv[1])
target.write_text('''<!doctype html><html lang="ko"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow">
<meta name="referrer" content="no-referrer"><title>MY SALARY 3.0 오프라인 검수</title>
<style>html,body,iframe{display:block;border:0;margin:0;width:100%;height:100%}</style></head>
<body><iframe title="MY SALARY 계산기"></iframe><noscript>자바스크립트를 실행하는 브라우저에서 열어주세요.</noscript>
<script type="application/json" id="pages">'''+data+'</script><script>'+controller+'</script></body></html>')
