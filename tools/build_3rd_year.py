#!/usr/bin/env python3
"""Turn a PYQ analysis Markdown file into the data block of 3rd-year/index.html.

  python3 tools/build_3rd_year.py ophthal=Ophthalmology.md fmt=FMT.md psm=PSM.md

Every row is checked: the paper list must match the printed frequency and every
paper must be in the file's own paper list. Any mismatch stops the build.
"""
import hashlib, json, re, sys
from pathlib import Path

PAGE = Path(__file__).resolve().parent.parent / '3rd-year' / 'index.html'
NAMES = {'ophthal': 'Ophthalmology', 'fmt': 'Forensic Medicine', 'psm': 'Community Medicine', 'ent': 'ENT'}
MON = 'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split()
TYPE = re.compile(r'^#+ .*\((VSAQ|SAQ|LAQ)s\)')
STOP = re.compile(r'^#+ .*(top 30|most repeated)', re.I)


def cells(line):
    return [c.strip().replace('**', '').replace('\\|', '|') for c in re.split(r'(?<!\\)\|', line.strip()[1:].rstrip()[:-1])]


def is_row(line):
    return line.startswith('|') and not re.match(r'^\|[\s:|-]+$', line)


def read_papers(lines, key):
    start = next(i for i, l in enumerate(lines) if re.match(r'^#+ .*Paper identification list', l, re.I))
    out = []
    for l in lines[start + 1:]:
        if l.startswith('#'):
            break
        if not is_row(l) or l.startswith('| Sr'):
            continue
        r = cells(l)
        if any('MCQs only' in c for c in r):
            continue
        name, _, extra = r[1].partition(' — ')
        name = re.sub(r' \(Paper \d+ in your file\)', '', name)
        m = re.search(r'\b(%s) (\d{4})' % '|'.join(MON), name)
        uni = name.startswith('Univ')
        full = ' – '.join(x for x in (r[2], extra) if x)
        p = {'id': name, 'l': name, 'inst': 'Univ' if uni else 'College',
             'y': int(m[2]) if m else 0, 'mo': MON.index(m[1]) + 1 if m else 0, 'full': full}
        if any(re.search(r'^Partial|unreadable', c) for c in r):
            p['st'] = r[-1]
        out.append(p)
    return out


def split_note(t):
    """Main question, and the remark on what single papers added or changed."""
    m = re.match(r'(.*?) — ((?:Add-on|Secondary topic): .*)$', t) or re.match(r'(.*?) — (.* – (?:University|Zydus|GMERS|%s) .*)$' % '|'.join(MON), t)
    if m:
        return m[1].strip(), m[2].strip()
    m = re.match(r'(.*?[.?]) \(((?:[^()]|\([^()]*\))*\b(?:Univ|Zydus|GMERS) (?:[^()]|\([^()]*\))*)\)$', t)
    if m:
        return m[1].strip(), m[2].strip()
    m = re.match(r'(.*?) \(((?:[A-Z][a-z]{2} )?\d{4} paper\b[^()]*)\)$', t) or re.match(r'(.*?)\. ((?:The three [^.]*? papers|\d{4} paper)\b.*)$', t)
    if m:
        return m[1].strip(), m[2].strip()
    return t, ''


def marks(cell):
    """'7\\*, 4' -> ([7, 4], '7* / 4')."""
    cell = cell.replace('\\*', '*')
    bits = [b.strip() for b in re.split(r',\s*', cell)]
    nums = []
    for b in bits:
        n = int(re.match(r'\d+', b)[0])
        if n not in nums:
            nums.append(n)
    return sorted(nums, reverse=True), bits


def paper_refs(cell, bits, known, key):
    out = []
    one = bits[0] if len(bits) == 1 else ''
    for part in re.split(r';\s*' if ';' in cell or '[' in cell else r',\s*', cell.replace('\\*', '*')):
        part = part.strip()
        loc = mk = ''
        m = re.match(r'(.*?) \[(.*)\]$', part)
        if m:
            part, loc = m[1], m[2]
            k = re.match(r'(.*), (\d+)M([*†]?)$', loc)
            if k:
                loc, mk = k[1], k[2] + k[3]
        if part not in known:
            m = re.match(r'(.*) \((\d[\d.+]*)\)$', part)
            if m:
                part, sp = m[1], m[2]
                tot = sum(map(float, sp.split('+')))
                mk = f'{tot:g} ({sp})'
        if part not in known:
            raise SystemExit(f'{key}: unknown paper {part!r} in {cell!r}')
        out.append([part, loc, mk or one])
    return out


def build(key, path):
    lines = Path(path).read_text(encoding='utf-8').splitlines()
    papers = read_papers(lines, key)
    known = {p['id'] for p in papers}
    d = {'key': key, 'name': NAMES[key], 'papers': papers, 'parts': [], 'chapters': [], 'q': []}
    sections = {}
    if key in ('ophthal', 'ent'):  # sections are printed only in the index table
        sec = None
        for l in lines:
            m = re.match(r'^\| \| \*\*Section [IVX]+\. (.+?)\*\*', l)
            if m:
                sec = m[1]
                d['parts'].append(sec)
            m = re.match(r'^\| (\d+) \|', l)
            if m and sec and int(m[1]) not in sections:
                sections[int(m[1])] = len(d['parts']) - 1
    ty, ids = '', set()
    for l in lines:
        if STOP.match(l):
            break
        m = re.match(r'^## Part \d+\w? — (.+)', l)
        if m:
            d['parts'].append(m[1])
            continue
        m = re.match(r'^#{2,3} (?:Chapter )?(\d+)[.:] (.+)', l)
        if m:
            no = int(m[1])
            part = sections.get(no, max(0, len(d['parts']) - 1) if not sections else 0)
            d['chapters'].append({'no': no, 'n': m[2].strip(), 'part': part})
            ty = ''
            continue
        m = TYPE.match(l)
        if m:
            ty = m[1]
            continue
        if not ty or not is_row(l) or l.startswith('| Question'):
            continue
        t, mk, fr, ps = cells(l)
        t = t.replace('\\*', '*')
        nums, bits = marks(mk)
        refs = paper_refs(ps, bits, known, key)
        pids = [r[0] for r in refs]
        if len(set(pids)) != len(pids) or len(pids) != int(fr):
            raise SystemExit(f'{key}: frequency {fr} but papers {pids}: {t}')
        for r in refs:
            if r[2] and int(re.match(r'\d+', r[2])[0]) not in nums:
                raise SystemExit(f'{key}: marks {r} not in {mk}: {t}')
        head, note = split_note(t)
        h = hashlib.md5(f"{ty}|{d['chapters'][-1]['n']}|{t}".encode()).hexdigest()[:8]
        assert h not in ids, t
        ids.add(h)
        q = {'t': head, 'c': len(d['chapters']) - 1, 'ms': nums, 'mt': ' / '.join(bits), 'ty': ty, 'p': pids, 'r': refs, 'id': h}
        if note:
            q['n'] = note[0].upper() + note[1:]
        d['q'].append(q)
    unused = known - {p for q in d['q'] for p in q['p']}
    if unused:
        raise SystemExit(f'{key}: papers with no questions: {unused}')
    check(d, lines)
    return d


def check(d, lines):
    """Compare with the unique-question totals printed in the file's audit."""
    want = {}
    for l in lines:
        m = re.match(r'^\| (Very Short|Short|Long) Answer Questions \| \d+ \| (\d+) \|', l)
        if m:
            want[{'Very Short': 'VSAQ', 'Short': 'SAQ', 'Long': 'LAQ'}[m[1]]] = int(m[2])
    got = {k: sum(q['ty'] == k for q in d['q']) for k in ('VSAQ', 'SAQ', 'LAQ')}
    if want != got:
        raise SystemExit(f"{d['key']}: audit says {want}, parsed {got}")
    print(f"{d['key']}: {len(d['papers'])} papers, {len(d['chapters'])} chapters, {len(d['q'])} questions {got}, asked {sum(len(q['p']) for q in d['q'])} times")


def main():
    html = PAGE.read_text(encoding='utf-8')
    for arg in sys.argv[1:]:
        key, path = arg.split('=', 1)
        data = json.dumps(build(key, path), ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
        tag = f'<script type="application/json" id="data-{key}">'
        html, n = re.subn(re.escape(tag) + r'.*?</script>', lambda _: tag + data + '</script>', html, flags=re.S)
        if n != 1:
            raise SystemExit(f'{key}: data block not found in {PAGE}')
    PAGE.write_text(html, encoding='utf-8')


if __name__ == '__main__':
    main()
