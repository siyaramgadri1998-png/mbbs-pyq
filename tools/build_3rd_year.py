#!/usr/bin/env python3
"""Turn a PYQ analysis Markdown file into the data block of 3rd-year/index.html.

  python3 tools/build_3rd_year.py ophthal=Ophthalmology.md fmt=FMT.md psm=PSM.md ent=ENT.md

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


# ---- ENT file: papers are numbered, and marks are given paper by paper ----
MONTH = re.compile(r'\b(January|February|March|April|May|June|July|August|September|October|November|December) (\d{4})')


def ent_papers(lines):
    start = next(i for i, l in enumerate(lines) if re.match(r'^#+ .*Paper identification list', l, re.I))
    out = []
    for l in lines[start + 1:]:
        if l.startswith('#'):
            break
        if not is_row(l) or l.startswith('| Sr'):
            continue
        r = cells(l)
        if 'MCQ sheet only' in r[-1]:
            continue
        name, m = r[1], MONTH.search(r[1])
        uni = name.startswith('University')
        exam = re.search(r'(1st|2nd|3rd|Second) (Sessional|Internal)', name)
        kind = f" {exam[1].replace('Second', '2nd')} {exam[2]}" if exam else ''
        set_ = re.search(r'\(Set \w\)', name)
        label = ('University' if uni else 'Zydus') + kind + f' {m[1][:3]} {m[2]}' + (f' {set_[0]}' if set_ else '')
        out.append({'id': label, 'l': label, 'inst': 'Univ' if uni else 'College', 'y': int(m[2]),
                    'mo': MON.index(m[1][:3]) + 1, 'full': name, 'no': int(r[0])})
    return out


def ent_row(row, by_no):
    """Same result as split_note + marks + paper_refs, for one ENT row."""
    t, mk, fr, ps = row
    lab = lambda x: re.sub(r'\bPapers? (\d+(?:(?:, | and )\d+)*)', lambda m: re.sub(r'\d+', lambda n: by_no[int(n[0])], m[1]), x)
    notes = []
    m = re.match(r'(.*?) \*\(Secondary: (.*)\)\*$', t)
    if m:
        t = m[1]
        notes.append('Secondary topic: ' + re.sub(r' \(Ch\. [\d, ]+\)', '', m[2]))
    m = re.match(r'(.*?) \((Papers? \d+.*)\)(.*)$', t)
    if m:
        t = m[1] + m[3]
        notes.insert(0, lab(m[2]))
    per, bits = {}, []
    for part in mk.split('<br>'):
        m = re.match(r'(.*): Papers? ([\d, ]+)$', part)
        bits.append(m[1] if m else part)
        for n in re.findall(r'\d+', m[2]) if m else by_no:
            per[int(n)] = bits[-1]
    nums = sorted({int(re.match(r'\d+', b)[0]) for b in bits}, reverse=True)
    refs = []
    for part in ps.split('<br>'):
        m = re.match(r'Paper (\d+): .* \[(.*), p\. \d+\]$', part)
        refs.append([by_no[int(m[1])], m[2].replace('-Q', '-', 1), per[int(m[1])]])
    return t, '; '.join(notes), nums, bits if len(bits) == 1 else [str(n) for n in nums], refs


def ent_check_log(d, lines, by_no):
    """Every entry must agree with the file's own log of printed questions."""
    log, paper = {}, None
    for l in lines:
        m = re.match(r'^## Paper (\d+):', l)
        if m:
            paper = by_no.get(int(m[1]))
        elif paper and is_row(l) and re.match(r'^\| (I|II|A|B)-Q', l):
            r = cells(l)
            log[paper, r[0].replace('-Q', '-', 1)] = (r[2], int(re.match(r'\d+', r[3])[0]), r[5])
    seen = set()
    for q in d['q']:
        for p, loc, mk in q['r']:
            k = (p, re.sub(r'(, part \d| \(printed as .*\))$', '', loc))
            if k not in log and (p, loc) in log:
                k = (p, loc)
            ty, m, ch = log[k]
            no = d['chapters'][q['c']]['no']
            if ty != q['ty'] or m != int(re.match(r'\d+', mk)[0]) or (no < 39 and str(no) not in re.findall(r'\d+', ch)):
                raise SystemExit(f'ent: {k} is {log[k]} in the log but {q["ty"]}, {mk}, chapter {no} in the table')
            seen.add(k)
    if seen != set(log):
        raise SystemExit(f'ent: in the log but not in the tables: {set(log) - seen}')
    print(f'ent: all {len(log)} logged questions matched')


def build(key, path):
    lines = Path(path).read_text(encoding='utf-8').splitlines()
    papers = ent_papers(lines) if key == 'ent' else read_papers(lines, key)
    by_no = {p.pop('no'): p['id'] for p in papers} if key == 'ent' else {}
    known = {p['id'] for p in papers}
    d = {'key': key, 'name': NAMES[key], 'papers': papers, 'parts': [], 'chapters': [], 'q': []}
    sections = {}
    if key == 'ophthal':  # sections are printed only in the index table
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
        m = re.match(r'^# PART \d+: (?:Section [IVX]+ — )?(.+)', l) if key == 'ent' else None
        if m:
            d['parts'].append('AETCOM' if m[1].startswith('Outside') else m[1].capitalize())
            continue
        l = l.replace('## Extra. ', '## Chapter 39. ')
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
        if key == 'ent':
            head, note, nums, bits, refs = ent_row((t, mk, fr, ps), by_no)
        else:
            nums, bits = marks(mk)
            refs = paper_refs(ps, bits, known, key)
            head, note = split_note(t)
        pids = [r[0] for r in refs]
        if len(set(pids)) != len(pids) or len(pids) != int(fr):
            raise SystemExit(f'{key}: frequency {fr} but papers {pids}: {t}')
        for r in refs:
            if r[2] and int(re.match(r'\d+', r[2])[0]) not in nums:
                raise SystemExit(f'{key}: marks {r} not in {mk}: {t}')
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
    if key == 'ent':
        ent_check_log(d, lines, by_no)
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
