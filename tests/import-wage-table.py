"""Rebuild the 2026 table from the official PDF with Poppler pdftotext."""
import hashlib
import json
from pathlib import Path
import re
import subprocess
import sys

pdf = Path(sys.argv[1])
if hashlib.sha256(pdf.read_bytes()).hexdigest() != "f18a9e8f447e1897674f634a8e8225199012f72459abcb2a1dd7fc86e30f7d3f":
    raise SystemExit("원문 버전이 다릅니다. 개정일과 표 구조를 확인하세요.")
rows = []
text = subprocess.check_output(["pdftotext","-layout",pdf,"-"],encoding="utf-8")
for line in text.splitlines():
    cells = line.replace(",","").split()
    if len(cells) == 13 and cells[0].isdigit() and int(cells[0]) >= 770 and all(re.fullmatch(r"\d+|-",v) for v in cells):
        rows.append([0 if v == "-" else int(v) for v in cells])
assert len(rows) == 646 and rows[0][0] == 770 and rows[-1][1] == 10000
assert all(a[1] == b[0] for a,b in zip(rows,rows[1:]))
js = ",\n".join(json.dumps(row,separators=(",",":")) for row in rows)
target = Path(__file__).resolve().parents[1]/"config/wage-table-2026.js"
target.write_text("// 소득세법 시행령 별표 2 (2026.2.27). 급여 구간은 천원, 세액은 원.\nconst wageTable = [\n"+js+'\n];\nif (typeof module !== "undefined") module.exports = wageTable;\n')
