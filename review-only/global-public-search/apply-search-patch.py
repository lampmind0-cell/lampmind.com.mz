"""Apply only the public-search replacement to a consolidated LampMind index; no backend changes."""
from pathlib import Path
import re, shutil, sys
dest=Path(sys.argv[1] if len(sys.argv)>1 else '.').resolve()
source=Path(__file__).resolve().parent
p=dest/'index.html'
s=p.read_text('utf-8')
pattern=r'<script id="lm-global-public-search">[\s\S]*?</script>'
replacement='<link rel="stylesheet" href="./global-public-search.css"><script src="./global-public-search.js" id="lm-global-public-search"></script>'
if len(re.findall(pattern,s))!=1: raise SystemExit('Expected one existing inline search; no changes applied.')
for name in ('global-public-search.js','global-public-search.css'):
    if (dest/name).exists(): raise SystemExit('Destination already has '+name+'; no changes applied.')
for name in ('global-public-search.js','global-public-search.css'): shutil.copy2(source/name,dest/name)
p.write_text(re.sub(pattern,lambda _:replacement,s,count=1),encoding='utf-8')
print('Installed public search module; verify consolidated site before publication.')
