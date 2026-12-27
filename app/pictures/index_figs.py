"""Lists every figure of the OpenStax books cloned under /home/user/openstax as one JSON lines file:
   python3 -I app/pictures/index_figs.py OUT.jsonl"""
import json, re, sys, subprocess, html
from pathlib import Path
BASE = Path('/home/user/openstax')
strip = lambda s: html.unescape(re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', '', s or ''))).strip()
out, seen = [], {}
for repo in sorted(BASE.iterdir()):
    mods = {}
    for col in (repo / 'collections').glob('*.xml'):
        x = col.read_text(encoding='utf8')
        name = strip(re.search(r'<md:title>(.*?)</md:title>', x, re.S)[1])
        lic = re.search(r'<md:license[^>]*url="([^"]+)"', x)
        slug = re.search(r'<md:slug>(.*?)</md:slug>', x)
        for m in re.findall(r'<col:module document="([^"]+)"', x):
            mods.setdefault(m, (name, lic and lic[1], slug[1] if slug else col.name.split('.')[0]))
    media = set(subprocess.run(['git', '-C', str(repo), 'ls-tree', '--name-only', 'HEAD', 'media/'], capture_output=True, text=True).stdout.split('\n'))
    for f in (repo / 'modules').glob('*/index.cnxml'):
        mid = f.parent.name
        if mid not in mods: continue
        x = f.read_text(encoding='utf8')
        mt = strip((re.search(r'<title>(.*?)</title>', x, re.S) or [0, ''])[1])
        for fig in re.findall(r'<figure.*?</figure>', x, re.S):
            cap = strip((re.search(r'<caption>(.*?)</caption>', fig, re.S) or [0, ''])[1])
            tit = strip((re.search(r'<title>(.*?)</title>', fig, re.S) or [0, ''])[1])
            for alt, src in re.findall(r'<media[^>]*?alt="([^"]*)".*?<image[^>]*?src="([^"]+)"', fig, re.S):
                p = 'media/' + src.split('/')[-1]
                if p not in media or (repo.name, p) in seen: continue
                seen[repo.name, p] = 1
                b, l, slug = mods[mid]
                out.append(dict(repo=repo.name, file=p, book=b, slug=slug, lic=l, module=mt, title=tit, cap=cap, alt=strip(alt)))
Path(sys.argv[1]).write_text('\n'.join(json.dumps(o, ensure_ascii=False) for o in out))
import collections
print(len(out), collections.Counter((o['book'], o['lic']) for o in out))
