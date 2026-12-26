#!/usr/bin/env python3
"""Turn the three PYQ analysis Markdown files into the data blocks of 1st-year/index.html.

  python3 tools/build_1st_year.py anat=Anatomy.md physio=Physiology.md biochem=Biochemistry.md

Each file has its own format, so each has its own reader. The frequency shown is
always the one printed in the file. Where a file does not say which paper it
means ("GMERS", "others", "AA-Oct-2024(context)"), that is kept as it is and
never filled in. Anything that does not add up is printed as CHECK.
"""
import hashlib, json, re, sys
from pathlib import Path

from build_3rd_year import MON, cells, is_row

PAGE = Path(__file__).resolve().parent.parent / '1st-year' / 'index.html'
NAMES = {'anat': 'Anatomy', 'physio': 'Physiology', 'biochem': 'Biochemistry'}
INST = {'Univ': 'University', 'Zydus': 'Zydus', 'GMERS': 'GMERS'}
WHO = {'Univ': 'University', 'Zydus': 'Zydus Medical College, Dahod', 'GMERS': 'GMERS Medical College, Godhra'}
ORDER = {'LAQ': 0, 'SAQ': 1}


def mon(m):
    return MON.index(m[:3]) + 1


def split_refs(cell):
    return [x.strip() for x in re.split(r',\s*(?![^()]*\))', cell) if x.strip()]


class Book:
    def __init__(self, key):
        self.d = {'key': key, 'name': NAMES[key], 'papers': [], 'parts': [], 'chapters': [], 'q': []}
        self.ids, self.pids, self.issues = set(), {}, []

    def check(self, msg):
        self.issues.append(msg)

    def paper(self, label, inst, y=0, mo=0, full='', st='', np=1):
        """np = how many real papers this entry stands for; 0 = the file does not say which paper."""
        if label not in self.pids:
            p = {'id': label, 'l': label, 'inst': 'Univ' if inst == 'Univ' else 'College', 'y': y, 'mo': mo, 'full': full or label}
            if st:
                p['st'] = st
            if np != 1:
                p['np'] = np
            self.pids[label] = p
            self.d['papers'].append(p)
        return label

    def add(self, text, note, ty, nums, freq, refs):
        """refs: [paper, place, marks, times]"""
        ch = self.d['chapters'][-1]
        h = hashlib.md5(f"{ty}|{ch['n']}|{text}".encode()).hexdigest()[:8]
        if h in self.ids:
            raise SystemExit(f'same question twice: {text}')
        self.ids.add(h)
        pids = [r[0] for r in refs]
        if len(set(pids)) != len(pids):
            raise SystemExit(f'same paper twice: {text}: {pids}')
        q = {'t': text, 'c': ch['no'], 'ms': nums, 'mt': ' / '.join(map(str, nums)), 'ty': ty, 'p': pids,
             'r': [r[:3] + ([r[3]] if r[3] != 1 else []) for r in refs], 'id': h}
        if sum(r[3] for r in refs) != freq:
            q['fr'] = freq
        if note:
            q['n'] = note
        self.d['q'].append(q)

    def done(self, total, univ):
        d = self.d
        d['chapters'].sort(key=lambda c: int(re.match(r'\d+', c['no'])[0]))
        at = {c['no']: i for i, c in enumerate(d['chapters'])}
        for q in d['q']:
            q['c'] = at[q['c']]
        for c in d['chapters']:
            c['part'] = 0
        d['q'].sort(key=lambda q: (q['c'], ORDER[q['ty']]))
        d['total'], d['univ'] = total, univ
        freq = lambda q: q.get('fr') or sum(r[3] if len(r) > 3 else 1 for r in q['r'])
        n = {t: (sum(q['ty'] == t for q in d['q']), sum(freq(q) for q in d['q'] if q['ty'] == t)) for t in ORDER}
        print(f"{d['key']}: {total} papers ({univ} university), {len(d['chapters'])} chapters, {len(d['q'])} questions, "
              f"asked {sum(map(freq, d['q']))} times; (questions, asked) {n}")
        for m in self.issues:
            print('  CHECK', m)
        return d


# ---- Anatomy: every entry has paper, question number and marks ----
def anat_paper(b, name, dated):
    m = re.fullmatch(r'(?:(Rem|Suppl|Addl|Prelim) )?(?:([A-Z][a-z]{2})-(\d{4})|(22-23)) (P-I|P-II|1st-IA|2nd-IA) \((Univ|Zydus|GMERS)(?:, (\d\d/\d\d))?\)', name)
    if not m:
        raise SystemExit(f'anat: unknown paper {name!r}')
    kind, mo, y, ses, no, inst, day = m.groups()
    base = name.replace(f', {day}', '') if day else name
    days = dated.get(base, set())
    if not day and len(days) > 1:
        raise SystemExit(f'anat: {name} could be any of {days}')
    day = day or next(iter(days), None)
    kind = {'Rem': 'Remedial', 'Suppl': 'Supplementary', 'Addl': 'Additional', 'Prelim': 'Prelim'}.get(kind, '')
    exam = no.replace('-IA', ' Internal')
    when = f'{mo} {y}' if y else '2022-23'
    label = ' '.join(x for x in (INST[inst], kind, when, exam) if x) + (f' ({day})' if len(days) > 1 else '')
    long = {'P-I': 'Paper I', 'P-II': 'Paper II'}.get(no, no.replace('-IA', ' Internal Assessment'))
    full = ' – '.join(x for x in (WHO[inst], kind, long, f'date {day}' if day else '') if x)
    return b.paper(label, inst, int(y or 0), mon(mo) if mo else 0, full,
                   '' if y else 'The analysis gives only the session 2022-23, not the exam date.')


def anat(lines):
    b, refre = Book('anat'), re.compile(r'(.+? \([^()]*\)) (.*?Q\..*) \((\d+)M\)|(.+? \([^()]*\)) (.*?Q\..*) \(\[UNCLEAR\]\)')
    dated = {}
    for m in re.finditer(r'(?:^|[|;] )((?:\w+ )?[\w-]+ (?:P-I|P-II|1st-IA|2nd-IA) \(\w+), (\d\d/\d\d)\)', '\n'.join(lines), re.M):
        dated.setdefault(m[1] + ')', set()).add(m[2])
    want, unit, ty, got = {}, None, '', {}
    for l in lines:
        m = re.match(r'^\| (\d+) \| .*? \| (\d+) \| (\d+) \| (\d+) \|$', l)
        if m and not unit:
            want[m[1]] = [int(x) for x in m.groups()[1:]]
        m = re.match(r'^## Unit (\d+): (.+)', l)
        if m:
            unit, ty = m[1], ''
            b.d['chapters'].append({'no': unit, 'n': m[2].strip()})
            got[unit] = {'LAQ': 0, 'SAQ': 0}
            continue
        m = re.match(r'^\*\*Total: ([\d,]+) \| Long Answer: (\d+) \| Short Answer: (\d+)\*\*', l)
        if m and [int(m[2]), int(m[3]), int(m[1])] != want[unit]:
            b.check(f'unit {unit}: heading {l} but summary table {want[unit]}')
        m = re.match(r'^### (Long|Short) Answer', l)
        if m:
            ty = m[1][0] + 'AQ'
            continue
        if not unit or not ty or not is_row(l) or l.startswith('| Topic'):
            continue
        t, fr, ps = cells(l)
        note = ''
        m = re.match(r'(.*) \(also (LA|SA)\)$', t)
        if m:
            t, note = m[1], f"Also asked as a {'long' if m[2] == 'LA' else 'short'} question."
        refs, nums = [], set()
        for x in ps.split('; '):
            m = refre.fullmatch(x)
            if not m:
                raise SystemExit(f'anat: cannot read {x!r}')
            name, loc, mk = m[1] or m[4], m[2] or m[5], m[3] or '?'
            loc = re.sub(r'^Sec-(\S+) ', r'Section \1, ', loc)
            refs.append([anat_paper(b, name, dated), loc, mk, 1])
            if mk != '?':
                nums.add(int(mk))
        if len(refs) != int(fr):
            raise SystemExit(f'anat: frequency {fr} but {len(refs)} papers: {t}')
        got[unit][ty] += int(fr)
        b.add(t, note, ty, sorted(nums, reverse=True), int(fr), refs)
    for u, w in want.items():
        g = [got[u]['LAQ'], got[u]['SAQ'], sum(got[u].values())]
        if g != w:
            b.check(f'unit {u}: file says {w} (long, short, total), rows add up to {g}')
    text = '\n'.join(lines)
    total = int(re.search(r'Total \((\d+) Readable', text)[1])
    if total != len(b.pids):
        b.check(f'file says {total} readable papers, rows name {len(b.pids)}')
    grand = int(re.search(r'covering ([\d,]+) non-MCQ', text)[1].replace(',', ''))
    if grand != sum(sum(g.values()) for g in got.values()):
        b.check(f'file says {grand} questions')
    return b.done(total, sum(p['inst'] == 'Univ' for p in b.d['papers']))


# ---- Physiology: papers are named loosely, often without Paper I/II or year ----
UNSAID = 'The analysis does not say which of these papers'


def physio(lines):
    b, inv, codes = Book('physio'), {}, {}
    for l in lines:
        r = cells(l) if re.match(r'^\| \d+ \| .* \| .* \| .* \| .* \|$', l) else []
        if len(r) != 5 or not r[0].isdigit():
            continue
        no = re.search(r'Paper (II|I)\b', r[2])[1]
        d = re.search(r'\d\d\.(\d\d)\.(\d{4})', r[4])
        m = re.search(r'([A-Z][a-z]{2})[a-z]*(?:/\w+)?-(\d{4})', r[4])
        y, mo = (int(m[2]), mon(m[1])) if m else (int(d[2]), int(d[1]))
        kind = r[1].split()[0].rstrip(',')
        if kind == 'University':
            inv.setdefault(f'Univ {MON[mo - 1]}-{y % 100}', []).append((no, y, mo, r))
            c = re.search(r'\b([A-Z]+)-\d{6}', r[1])
            if c:
                codes[c[1]] = f'Univ {MON[mo - 1]}-{y % 100}'
        elif kind == 'Preliminary':
            inv['Prelim'] = [(no, y, mo, r)]
        else:
            inv[f'{kind} P{no} {r[3][2:]}'] = [(no, y, mo, r)]
    total, univ = sum(map(len, inv.values())), sum(len(v) for k, v in inv.items() if k.startswith('Univ'))
    if total != int(re.search(r'Total Papers Scanned: (\d+)', '\n'.join(lines))[1]):
        b.check(f'inventory has {total} papers')

    def entry(name):
        """(label, place) of a named paper, or None if the file names no paper."""
        m = re.fullmatch(r'(Univ [A-Z][a-z]{2}-\d\d)(?: P(I|II))?', name)
        if m and m[1] in inv:
            ps = sorted(inv[m[1]])
            _, y, mo, _ = ps[0]
            code = ' and '.join(f"Paper {p[0]}: {re.sub('^University ', '', p[3][1])}" for p in ps)
            return b.paper(f'University {MON[mo - 1]} {y}', 'Univ', y, mo, f'University – {code}',
                           'This entry covers both papers of this exam, because the analysis mostly does not say Paper I or Paper II.', len(ps)), f'Paper {m[2]}' if m[2] else ''
        if name in inv:
            (no, y, mo, r), = inv[name]
            if name == 'Prelim':
                return b.paper(f'Prelim {MON[mo - 1]} {y}', 'College', y, mo, 'Preliminary Exam – Paper I', 'The analysis does not name the college.'), ''
            inst = name.split()[0]
            return b.paper(f'{inst} {MON[mo - 1]} {y} P-{no}', inst, y, mo, f'{WHO[inst]} – Paper {no}, session {r[3]}'), ''
        m = re.fullmatch(r'(Zydus|GMERS)(?: P(I|II))?', name)
        if m:
            return b.paper(f"{m[1]}{' P-' + m[2] if m[2] else ''} (year not given)", m[1], 0, 0, WHO[m[1]] + (f' – Paper {m[2]}' if m[2] else ''),
                           f"The analysis writes only “{name}” for these questions, without the {'year' if m[2] else 'year or paper'}.", 0), ''
        m = re.fullmatch(r'(GMERS) ([A-Z][a-z]{2})-(\d\d)', name)
        if m:
            b.check(f'“{name}” is not in the file\'s own paper list')
            return b.paper(f'GMERS {m[2]} 20{m[3]}', 'GMERS', 2000 + int(m[3]), mon(m[2]), WHO['GMERS'],
                           'This name is used in the analysis but is missing from its own paper list.', 0), ''

    ty = ''
    for l in lines:
        if l.startswith('## PHASE 6'):
            break
        m = re.match(r'^### UNIT (\d+)(?: & (\d+))? — (.+)', l)
        if m:
            n = m[3].strip()
            b.d['chapters'].append({'no': m[1] + (f'–{m[2]}' if m[2] else ''), 'n': n if n == 'AETCOM' else re.sub(r"[A-Za-z]+", lambda w: w[0].capitalize(), n)})
            continue
        m = re.match(r'^\*\*(SHORT|LONG) ANSWER \((\d+) marks\)', l)
        if m:
            ty, mark = m[1][0] + 'AQ', int(m[2])
            continue
        if not ty or not is_row(l) or l.startswith('| Repeat'):
            continue
        fr, t, ps = cells(l)
        fr, note = int(fr), ''
        if ps == '—':
            b.check(f'left out, only a pointer to another unit: “{t.replace("*", "")}” ({fr})')
            continue
        m = re.match(r'(.*?) \*\((.*)\)\*$', t)
        if m:
            t, note = m[1], m[2][0].upper() + m[2][1:] + '.'
        refs, others, odd = {}, False, []
        for x in split_refs(ps):
            if x == 'others':
                others = True
                continue
            m = re.fullmatch(r'(.*?)(?:×(\d))?(?: \((.*)\))?', x)
            name, k, say = m[1], int(m[2] or 1), m[3]
            name = re.sub(r'^Prelim 21$', 'Prelim', name)
            m = re.fullmatch(r'([A-Z]+)-?(PII|PI|paper|)', name)
            if m and m[1] in codes:
                name = codes[m[1]] + (' ' + m[2] if m[2].startswith('P') else '')
            e = entry(name)
            if not e:
                odd.append(x)
                continue
            place = ', '.join(y for y in (e[1], f'“{say}”' if say else '') if y)
            if e[0] in refs:
                refs[e[0]][3] += k
                refs[e[0]][1] = ', '.join(y for y in (refs[e[0]][1], place) if y)
            else:
                refs[e[0]] = [e[0], place, str(mark), k]
        named = sum(r[3] for r in refs.values())
        rest = fr - named
        add = []
        if odd:
            add.append('The analysis also writes ' + ' and '.join(f'“{x}”' for x in odd) + ', which is not a clear paper name.')
        if rest < 0 or (others and rest - len(odd) <= 0):
            add.append(f"The analysis prints {fr} papers for this question but lists {named}{' and “others”' if others else ''}.")
            b.check(f'{ty} “{t}”: frequency {fr}, but lists {ps}')
        elif rest - len(odd) > 0 and not others:
            b.check(f'{ty} “{t}”: frequency {fr}, but lists only {ps}')
        b.add(t, ' '.join([note] * bool(note) + add), ty, [mark], fr, list(refs.values()))
    top_lists(b, lines, r'^### MOST REPEATED (SHORT|LONG)', 1, 2)
    return b.done(total, univ)


# ---- Biochemistry: no marks and no question numbers in the file ----
def biochem(lines):
    b, inv = Book('biochem'), {}
    for l in lines:
        m = re.match(r'^- (Univ|Zydus|GMERS)(?: Godhra)? (.*?) ?Paper-(II|I)(?: \((.*)\))?$', l)
        if not m:
            continue
        inst, rest, no, code = m.groups()
        d = re.search(r'(?:([A-Z][a-z]{2})(?:/[A-Z][a-z]{2})?-\d{4}/)?([A-Z][a-z]{2})(?:/[A-Z][a-z]{2})?-(\d{4})', rest)
        full = f"{WHO[inst]} – {rest}, Paper {no}" + (f' ({code})' if code else '')
        if inst == 'GMERS':
            ses = re.search(r'20(\d\d-\d\d)', rest)[1]
            dd = re.fullmatch(r'\d\d\.(\d\d)\.(\d{4})', code or '')
            y, mo = (int(dd[2]), int(dd[1])) if dd else (0, 0)
            key, label = f'GMERS {ses}', f'GMERS {MON[mo - 1]} {y} P-{no}' if y else f'GMERS 20{ses} P-{no}'
        else:
            y, mo = int(d[3]), mon(d[2])
            rem = 'Remedial' in rest
            key = 'Zydus Remedial' if rem else f'{inst} {d[2]}-{y}'
            label = f"{INST[inst]} {'Remedial ' if rem else ''}{d[2]} {y} P-{no}"
        inv[key, no] = (label, inst, y, mo, full, '' if y else 'The analysis gives only the session 2024-25, not the exam date.')
    text = '\n'.join(lines)
    total = int(re.search(r'TOTAL PAPERS SCANNED = (\d+)', text)[1])
    if len(inv) != total:
        b.check(f'file says {total} papers, its list has {len(inv)}')

    def entry(x):
        m = re.fullmatch(r'(.*?) ?(?:\b(PII|PI))? ?(?:\((.*)\))?', x)
        name, no, say = m[1].strip(), (m[2] or '')[1:], m[3]
        place = f'“{say}”' if say else ''
        name = re.sub(r'^(\w+-\d{4}) Zydus$', r'Zydus \1', name)
        name = re.sub(r'^(EEN|EEM)-2022$', lambda m: {'EEN': 'Univ Mar-2022', 'EEM': 'Univ Jan-2022'}[m[1]], name)
        name = re.sub(r'^(?:[A-Z]{1,3}-)?([A-Z][a-z]{2}-\d{4})$', r'Univ \1', name)
        if (name, no) in inv:
            return b.paper(*inv[name, no]), place
        if name in ('GMERS-context', 'Zydus'):
            inst = name[:5]
            return b.paper(f'{inst} (paper not given)', inst, 0, 0, WHO[inst], f'The analysis writes only “{x}” here, without the year or paper.' if inst == 'GMERS' else 'The analysis writes only “Zydus” here, without the year or paper.', 0), place or '“context”'
        same = [v for (k, _), v in inv.items() if k == name]
        if not same:
            raise SystemExit(f'biochem: unknown paper {x!r}')
        _, inst, y, mo, *_ = same[0]
        base = same[0][0].rsplit(' P-', 1)[0]
        if no:
            missing.setdefault(f'{base} P-{no}', []).append(x)
            return b.paper(f'{base} P-{no}', inst, y, mo, f'{WHO[inst]} – Paper {no}', 'This paper is used in the analysis but is missing from its own list of 32 papers.', 0), place
        return b.paper(f'{base} (paper not given)', inst, y, mo, WHO[inst], 'The analysis does not say Paper I or Paper II for these questions.', 0), place

    ty, missing = '', {}
    for l in lines:
        if l.startswith('## FINAL SUMMARY'):
            break
        m = re.match(r'^## UNIT (\d+): (.+)', l)
        if m:
            b.d['chapters'].append({'no': m[1], 'n': m[2].strip()})
            continue
        m = re.match(r'^### (LONG|SHORT) ANSWER', l)
        if m:
            ty = m[1][0] + 'AQ'
            continue
        if not ty or not is_row(l) or l.startswith('| Question'):
            continue
        t, fr, ps = cells(l)
        if fr == '—':
            continue  # "no long question in this unit"
        refs = []
        for x in split_refs(ps):
            p, place = entry(x)
            refs.append([p, place, '', 1])
        if len(refs) != int(fr):
            b.check(f'{ty} “{t}”: frequency {fr}, but lists {len(refs)} papers')
        b.add(t, '', ty, [], int(fr), refs)
    for p, xs in missing.items():
        b.check(f'{p} is used {len(xs)} times but is not in the list of {total} papers')
    for v in inv.values():
        if v[0] not in b.pids:
            b.check(f'{v[0]} is in the list of papers but no question names it')
    top_lists(b, lines, r'^### TOP \d+ MOST REPEATED (SHORT|LONG)', 2, 1)
    return b.done(total, sum(v[1] == 'Univ' for v in inv.values()))


def top_lists(b, lines, head, fcol, tcol):
    """Compare the file's own "most repeated" lists with its unit tables."""
    words = lambda s: {w[:6] for w in re.findall(r'[a-z0-9₂]{3,}', s.lower())} - {'define', 'functi', 'clinic', 'case', 'and', 'types', 'one'}
    freq = lambda q: q.get('fr') or sum(r[3] if len(r) > 3 else 1 for r in q['r'])
    ty = ''
    for l in lines:
        m = re.match(head, l)
        if m:
            ty = m[1][0] + 'AQ'
        elif l.startswith('#'):
            ty = ''
        elif ty and is_row(l) and re.match(r'^\| \d', l):
            r = cells(l)
            w, f = words(r[tcol]), int(r[fcol])
            hit = sorted((q for q in b.d['q'] if q['ty'] == ty), key=lambda q: -len(w & words(q['t'])) / (len(w | words(q['t'])) or 1))
            if not any(w & words(q['t']) and freq(q) == f for q in hit[:3]):
                b.check(f"top list {ty} #{r[0]} “{r[tcol]}” says {f}; closest in unit tables: “{hit[0]['t']}” {freq(hit[0])}")


def main():
    html = PAGE.read_text(encoding='utf-8')
    for arg in sys.argv[1:]:
        key, path = arg.split('=', 1)
        d = {'anat': anat, 'physio': physio, 'biochem': biochem}[key](Path(path).read_text(encoding='utf-8').splitlines())
        data = json.dumps(d, ensure_ascii=False, separators=(',', ':')).replace('<', '\\u003c')
        tag = f'<script type="application/json" id="data-{key}">'
        html, n = re.subn(re.escape(tag) + r'.*?</script>', lambda _: tag + data + '</script>', html, flags=re.S)
        if n != 1:
            raise SystemExit(f'{key}: data block not found in {PAGE}')
    PAGE.write_text(html, encoding='utf-8')


if __name__ == '__main__':
    main()
