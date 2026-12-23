#!/usr/bin/env python3
"""Auditoria não destrutiva do site LampMind. Apenas lê ficheiros."""
from pathlib import Path
from html.parser import HTMLParser
from collections import Counter
import json, re

ROOT = Path(__file__).resolve().parents[1]
IGNORE = {".git", "node_modules", ".venv", "dist", "build"}
class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.ids=[]; self.links=[]; self.images=[]; self.scripts=[]; self.forms=0
    def handle_starttag(self, tag, attrs):
        a=dict(attrs)
        if a.get("id"): self.ids.append(a["id"])
        if tag in ("a","link") and a.get("href"): self.links.append(a["href"])
        if tag=="img": self.images.append({"src":a.get("src",""),"alt":a.get("alt")})
        if tag=="script" and a.get("src"): self.scripts.append(a["src"])
        if tag=="form": self.forms+=1

def local_url(url):
    return bool(url) and not (url.startswith(("#","//","data:","mailto:","tel:","javascript:")) or re.match(r"^[a-zA-Z][a-zA-Z0-9+.-]*:",url))

pages=sorted(p for p in ROOT.rglob("*.html") if not any(x in IGNORE for x in p.relative_to(ROOT).parts))
all_files=sorted(p for p in ROOT.rglob("*") if p.is_file() and not any(x in IGNORE for x in p.relative_to(ROOT).parts))
report={"pages":[],"file_count":len(all_files),"file_extensions":dict(Counter(p.suffix.lower() or "[sem extensão]" for p in all_files))}
for p in pages:
    doc=Page(); doc.feed(p.read_text(encoding="utf-8",errors="replace"))
    duplicates=sorted(k for k,v in Counter(doc.ids).items() if v>1)
    missing=[]
    for url in doc.links+doc.scripts+[i["src"] for i in doc.images]:
        if not local_url(url): continue
        path=url.split("?",1)[0].split("#",1)[0].lstrip("/")
        if not path: continue
        target=(ROOT/path if url.startswith("/") else p.parent/path)
        if not target.exists(): missing.append(url)
    report["pages"].append({"path":str(p.relative_to(ROOT)),"ids":len(doc.ids),"duplicate_ids":duplicates,"links":len(doc.links),"images":len(doc.images),"images_without_alt":sum(i["alt"] is None for i in doc.images),"forms":doc.forms,"external_scripts":sum(not local_url(s) for s in doc.scripts),"missing_local_assets":sorted(set(missing))})
out=ROOT/"lampmind-audit-report.json"
out.write_text(json.dumps(report,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
print(json.dumps(report,ensure_ascii=False,indent=2))
if not (ROOT/"index.html").is_file(): raise SystemExit("ERRO: index.html ausente")
