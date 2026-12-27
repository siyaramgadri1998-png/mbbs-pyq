"""Matches every line of map/*.txt to a picture and lists what is missing. Used by build.py; run alone to check:
   python3 app/pictures/resolve.py FIGS.jsonl DRAWINGS.json [subject ...]"""
import json, sys, re
from pathlib import Path
HERE = Path(__file__).parent
DATA = json.loads((HERE.parent / 'data.json').read_text())
SUBJECTS = {s['id']: s for y in DATA['years'] for s in y['subjects']}
times = lambda t: sum(q['times'] for q in t['questions'])

def resolve(figs_file, drawings_file, only=()):
    figs = [json.loads(l) for l in open(figs_file)]
    drawn = json.load(open(drawings_file))
    out, problems = {'chapters': {}, 'topics': {}, 'files': {}}, []
    def find(src, where):
        if src in drawn: return 'd:' + src
        if re.fullmatch(r'[a-z][a-z0-9-]*', src): problems.append(f'{where}: drawing "{src}" is missing'); return None
        hits = [f for f in figs if f['file'][6:].startswith(src)] or [f for f in figs if src in f['file']]
        names = {f['file'] for f in hits}
        if len(names) != 1: problems.append(f'{where}: "{src}" ' + ('not found' if not names else f'fits {sorted(names)[:5]}')); return None
        f = hits[0]; key = re.sub(r'\W+', '-', f['file'][6:].rsplit('.', 1)[0]).strip('-').lower()
        out['files'][key] = f; return key
    for sid, s in SUBJECTS.items():
        f = HERE / 'map' / f'{sid}.txt'
        if only and sid not in only: continue
        rows = {}
        for line in (f.read_text().splitlines() if f.exists() else []):
            if '=' in line and not line.startswith('#'):
                a, b = (x.strip() for x in line.split('=', 1)); rows[a] = b
        used = set()
        for i, c in enumerate(s['chapters'], 1):
            if str(i) in rows: used.add(str(i)); out['chapters'][c['id']] = find(rows[str(i)], c['id'])
            else: problems.append(f"{c['id']} {c['name']}: chapter has no picture")
        for t in (t for c in s['chapters'] for t in c['topics']):
            h = t['id'].split('-t-')[1]; k = next((k for k in rows if len(k) >= 4 and h.startswith(k)), None)
            if k in used: problems.append(f"{sid} {k} fits two topics, make it longer: {h} {t['title'][:50]}")
            elif k: used.add(k); out['topics'][t['id']] = find(rows[k], t['id'])
            elif times(t) >= 3: problems.append(f"{sid} {h[:4]} asked {times(t)}: {t['title'][:70]}: no picture")
        problems += [f'{sid}: map line "{k}" fits nothing' for k in rows.keys() - used]
    return out, problems

if __name__ == '__main__':
    out, problems = resolve(sys.argv[1], sys.argv[2], sys.argv[3:])
    print('\n'.join(problems)); print(len(out['topics']), 'topics,', len(out['chapters']), 'chapters,', len(problems), 'problems')
