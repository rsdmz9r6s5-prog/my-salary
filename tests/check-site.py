from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json
import os
import re
import unittest
import xml.etree.ElementTree as ET
from site_files import ROUTES

ROOT = Path(__file__).resolve().parents[1]
BASE = "https://rsdmz9r6s5-prog.github.io/my-salary/"
PAGES = [ROOT / "index.html", *ROOT.glob("*/index.html")]

class Markup(HTMLParser):
    def __init__(self, text):
        super().__init__()
        self.tags = []
        self.feed(text)

    def handle_starttag(self, tag, attrs):
        self.tags.append((tag, dict(attrs)))

class SiteChecks(unittest.TestCase):
    def test_pages(self):
        self.assertCountEqual([str(p.relative_to(ROOT)).removesuffix("index.html").rstrip("/") for p in PAGES], ROUTES)
        titles, descriptions = set(), set()
        for page in PAGES:
            with self.subTest(page=page):
                html = page.read_text()
                title = re.search("<title>(.*?)</title>", html)[1]
                self.assertNotIn(title,titles)
                titles.add(title)
                tags = Markup(html).tags
                meta = {a.get("name"):a.get("content") for t,a in tags if t=="meta"}
                self.assertIn("viewport",meta)
                self.assertEqual(meta["robots"], os.environ.get("SITE_ROBOTS", "noindex,nofollow"))
                self.assertNotIn(meta["description"],descriptions)
                descriptions.add(meta["description"])
                self.assertEqual(sum(t=="h1" for t,a in tags),1)
                urls = [a["href"] for t,a in tags if t=="link" and a.get("rel")=="canonical"]
                self.assertEqual(urls,[BASE+str(page.relative_to(ROOT)).removesuffix("index.html")])
                csp = next(a["content"] for t,a in tags if t=="meta" and a.get("http-equiv","").lower()=="content-security-policy")
                self.assertIn("connect-src",csp)
                self.assertNotIn("connect-src *",csp)
                self.assertNotIn("doubleclick.net",html)
                self.assertNotIn("googlesyndication.com",html)
                self.assertTrue(any(t=="script" and a.get("src","").endswith("assets/analytics.js") for t,a in tags))
                self.assertNotIn("adsbygoogle", html)
                self.assertIn("script-src 'self'",csp)
                self.assertNotIn("unsafe-eval",csp)
                self.assertTrue(any(t=="script" and a.get("src") for t,a in tags))
                for t,a in tags:
                    src = a.get("src") or a.get("href")
                    if not src:
                        continue
                    url = urlsplit(src)
                    if url.scheme:
                        self.assertIn(t,["link","a"])
                        self.assertEqual(url.scheme,"https")
                    else:
                        target = page.parent / url.path if url.path else page
                        if target.is_dir():
                            target /= "index.html"
                        self.assertTrue(target.is_file(),src)
                        if url.fragment:
                            self.assertIn('id="'+url.fragment+'"',target.read_text())
    def test_monetization_disabled(self):
        config = json.loads((ROOT/"config/monetization.json").read_text())
        self.assertIs(config["enabled"],False)
        self.assertIsNone(config["publisherId"])
        self.assertFalse(config["slots"])
    def test_sitemap(self):
        urls=[n.text for n in ET.parse(ROOT/"sitemap.xml").findall(".//{*}loc")]
        self.assertCountEqual(urls,[BASE+str(p.relative_to(ROOT)).removesuffix("index.html") for p in PAGES])
        self.assertEqual((ROOT/"sitemap.txt").read_text(encoding="utf-8").splitlines(), urls)

if __name__ == "__main__":
    unittest.main()
