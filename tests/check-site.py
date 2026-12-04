from pathlib import Path
import json
import unittest
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]

class SiteChecks(unittest.TestCase):
    def test_pages(self):
        for name in ("index.html", "salary/index.html", "salary-compare/index.html", "hourly-pay/index.html", "tax/index.html", "net-pay/index.html", "insurance/index.html", "tax-checklist/index.html", "pay-tools/index.html", "retirement/index.html"):
            page = (ROOT / name).read_text(encoding="utf-8")
            self.assertIn("<title>", page)
            self.assertIn("viewport", page)
            self.assertIn("<script>", page)
            self.assertNotIn("adsbygoogle", page)
    def test_monetization_disabled(self):
        config = json.loads((ROOT / "config/monetization.json").read_text())
        self.assertIs(config["enabled"], False)
        self.assertIsNone(config["publisherId"])
    def test_sitemap(self):
        ns = {"s": "http://www.sitemaps.org/schemas/sitemap/0.9"}
        urls = ET.parse(ROOT / "sitemap.xml").findall("s:url/s:loc", ns)
        base = "https://rsdmz9r6s5-prog.github.io/my-salary/"
        self.assertGreaterEqual(len(urls), 10)
        for url in urls:
            self.assertTrue(url.text.startswith(base))
            self.assertTrue((ROOT / url.text[len(base):] / "index.html").is_file())

if __name__ == "__main__":
    unittest.main()
