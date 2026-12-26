#!/usr/bin/env python3
"""Build mercury.html: the three 1st year PYQ analyses in the Mercury page style.

  python3 tools/build_mercury.py Anatomy.md Physiology.md Biochemistry.md

Questions, frequencies and papers are printed exactly as the Markdown files give
them. The page is one self-contained file (font embedded), so it also works when
sent around on its own.
"""
import base64, re, sys
from html import escape
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
HOT = 5  # asked this often or more: solid badge


def inline(s):
    s = escape(s.strip(), quote=False).replace('[UNCLEAR]', 'marks unclear')
    s = re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', s)
    return re.sub(r'\*(.+?)\*', r'<em>\1</em>', s)


def cells(line):
    return [c.strip() for c in line.strip().strip('|').split('|')]


def tables(lines):
    """Yield (header, rows) for every Markdown table."""
    i = 0
    while i < len(lines):
        if lines[i].startswith('|') and i + 1 < len(lines) and re.match(r'^\|[\s:|-]+\|$', lines[i + 1]):
            head, rows, i = cells(lines[i]), [], i + 2
            while i < len(lines) and lines[i].startswith('|'):
                rows.append(cells(lines[i]))
                i += 1
            yield head, rows
        else:
            i += 1


def split_papers(s):
    if s in ('—', ''):
        return []
    sep = ';' if ';' in s or re.search(r'Q\.\d', s) else ','
    return [x.strip() for x in re.split(sep + r'\s*(?![^()]*\))', s) if x.strip()]


def read_units(text):
    units = []
    for block in re.split(r'\n(?=#{1,4} )', text):
        lines = block.strip().split('\n')
        head = lines[0]
        m = re.match(r'#+ UNIT ([\d &]+?)\s*[:—]\s*(.+)', head, re.I)
        if m:
            name = m[2].strip()
            if name.isupper():
                name = name.title().replace('Aetcom', 'AETCOM')
            units.append({'no': m[1].strip(), 'name': name, 'groups': [], 'notes': []})
        elif head.startswith('## '):
            units.append(None)  # some other chapter of the file: not a unit
        if not units or units[-1] is None:
            continue
        u = units[-1]
        kind = None
        chunk = []

        def flush():
            for h, rows in tables(chunk):
                low = [c.lower() for c in h]
                fi = next(i for i, c in enumerate(low) if c in ('freq', 'frequency', 'repeat'))
                qi = next(i for i, c in enumerate(low) if c in ('topic', 'question'))
                pi = next(i for i, c in enumerate(low) if c.startswith(('asked', 'papers')))
                qs = [r for r in rows if r[fi].isdigit()]
                u['notes'] += [r[qi].strip('()') for r in rows if not r[fi].isdigit()]
                if qs:
                    u['groups'].append((kind[0], kind[1], [(r[qi], int(r[fi]), split_papers(r[pi])) for r in qs]))
            chunk.clear()

        for l in lines:
            k = re.search(r'\b(long|short) answer( \((\d+) marks\))?', l, re.I)
            if k and re.match(r'(#+|\*\*)\s*(long|short)', l, re.I):
                flush()
                kind = ('la' if k[1].lower() == 'long' else 'sa', k[3])
            elif l.startswith('> **Most'):
                u['notes'].append(l[2:])
            elif l.startswith('*No Long'):
                u['notes'].insert(0, l.strip('*'))
            else:
                chunk.append(l)
        flush()
    units = [u for u in units if u]
    for u in units:
        u['groups'].sort(key=lambda g: g[0])
    return sorted(units, key=lambda u: int(re.match(r'\d+', u['no'])[0]))


def section(text, start, end=r'\n#{1,3} |\Z'):
    m = re.search(start + r'[^\n]*\n(.*?)(?=' + end + ')', text, re.S)
    if not m:
        raise SystemExit(f'not found: {start}')
    return m[1].strip()


def ranking(text, start):
    h, rows = next(tables(section(text, start).split('\n')))
    low = [c.lower() for c in h]
    q, f = low.index('question'), next(i for i, c in enumerate(low) if c in ('repeat', 'frequency'))
    ui = low.index('unit') if 'unit' in low else None
    return [(r[q], int(r[f]), r[ui] if ui is not None else '') for r in rows]


def badge(n):
    return f'<span class="freq{" freq-hot" if n >= HOT else ""}">{n}<i aria-hidden="true">×</i><span class="vh"> times</span></span>'


def rank_html(items):
    return '<ol class="rank">' + ''.join(
        f'<li><span class="rank-q">{inline(q)}{f"<small>{inline(u)}</small>" if u else ""}</span>{badge(n)}</li>'
        for q, n, u in items) + '</ol>'


def card(cls, label, title, meta, body):
    return (f'<details class="component-card {cls}"><summary><span class="card-text"><span class="type-meta">{label}</span>'
            f'<span class="card-name">{title}</span><span class="card-meta">{meta}</span></span>'
            f'<span class="chev" aria-hidden="true"></span></summary><div class="card-body">{body}</div></details>')


def plural(n, w):
    return f'{n:,} {w}' + ('' if n == 1 else 's')


def unit_html(u, top):
    asked = sum(n for g in u['groups'] for _, n, _ in g[2])
    rows = sum(len(g[2]) for g in u['groups'])
    body = ''.join(f'<p class="unit-note">{inline(n)}</p>' for n in u['notes'])
    for kind, marks, qs in u['groups']:
        body += (f'<section class="group" data-t="{kind}"><h4 class="sub-title">{"Long" if kind == "la" else "Short"} answer questions'
                 f'<span>{f"{marks} marks · " if marks else ""}{plural(len(qs), "question")}</span></h4><div class="type-table">')
        for q, n, ps in qs:
            body += (f'<details class="q"><summary><span class="q-text">{inline(q)}</span>{badge(n)}</summary>'
                     + ('<ul class="papers">' + ''.join(f'<li>{inline(p)}</li>' for p in ps) + '</ul>' if ps
                        else '<p class="papers-none">The analysis file does not name the papers.</p>') + '</details>')
        body += '</div></section>'
    meta = (f'{plural(rows, "question")} · asked {asked:,} times'
            f'<span class="weight" aria-hidden="true"><i style="width:{asked / top * 100:.1f}%"></i></span>')
    return card('unit', f'Unit {u["no"]}', inline(u['name']), meta, body)


def subject(key, name, papers, desc, units, ranks, extra):
    asked = [sum(n for g in u['groups'] for _, n, _ in g[2]) for u in units]
    print(f'{name}: {len(units)} units, {sum(len(g[2]) for u in units for g in u["groups"])} questions, asked {sum(asked)}')
    out = (f'<section class="section subject" id="{key}"><div class="section-header"><p class="section-label">{papers} papers · {len(units)} units</p>'
           f'<h2 class="section-title">{name}</h2><p class="section-desc">{desc}</p></div>')
    if ranks:
        out += '<div class="aside"><h3 class="sub-title">Most repeated</h3>'
        out += ''.join(card('list', 'Ranking', t, m, rank_html(r)) for t, m, r in ranks) + '</div>'
    out += '<h3 class="sub-title">Units</h3>' + ''.join(unit_html(u, max(asked)) for u in units)
    return out + f'<div class="aside"><h3 class="sub-title">About this analysis</h3>{extra}</div></section>'


def anatomy_ranking(units, kind, n):
    """The Anatomy file has no overall ranking, so rank its own rows."""
    rows = [(q, f, u['name']) for u in units for g in u['groups'] if g[0] == kind for q, f, _ in g[2]]
    return sorted(rows, key=lambda r: -r[1])[:n]


def main(anat, physio, bio):
    A, P, B = (Path(f).read_text(encoding='utf-8') for f in (anat, physio, bio))
    for t, w in ((A, 'ANATOMY'), (P, 'Physiology'), (B, 'Biochem')):
        if w not in t[:300]:
            raise SystemExit(f'{w}: wrong file or wrong order')

    au, pu, bu = read_units(A), read_units(P), read_units(B)

    h, rows = next(tables(section(A, '## Executive Summary').split('\n')))
    dist = ('<div class="scroll"><table><thead><tr>' + ''.join(f'<th>{inline(c)}</th>' for c in h) + '</tr></thead><tbody>'
            + ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>' for r in rows) + '</tbody></table></div>')
    intro = section(A, '## Executive Summary').split('\n')[0]
    a_html = subject('anatomy', 'Anatomy', 62,
        '1,348 non-MCQ questions from University, Zydus Medical College Dahod and GMERS Medical College Godhra papers, 2021–2026.',
        au,
        [('Top 20 long answers', 'Ranked from the unit tables', anatomy_ranking(au, 'la', 20)),
         ('Top 30 short answers', 'Ranked from the unit tables', anatomy_ranking(au, 'sa', 30))],
        card('list', 'Summary', 'Unit distribution', 'Long and short questions per unit', f'<p class="unit-note">{inline(intro)}</p>{dist}'))

    h, rows = next(tables(section(P, '### Paper Inventory').split('\n')))
    inv = ('<div class="scroll"><table><thead><tr>' + ''.join(f'<th>{inline(c)}</th>' for c in h) + '</tr></thead><tbody>'
           + ''.join('<tr>' + ''.join(f'<td>{inline(c)}</td>' for c in r) + '</tr>' for r in rows) + '</tbody></table></div>')
    qc = section(P, '## PHASE 7', r'\Z')
    qhtml = ''
    for para in re.split(r'\n\s*\n', qc):
        if para.startswith('### '):
            qhtml += f'<h4 class="sub-title">{inline(para[4:])}</h4>'
        elif para.startswith('- '):
            qhtml += '<ul class="plain">' + ''.join(f'<li>{inline(x[2:])}</li>' for x in para.split('\n')) + '</ul>'
        else:
            qhtml += ''.join(f'<p class="unit-note">{inline(x)}</p>' for x in re.split(r'(?=✓)', para) if x.strip())
    p_html = subject('physiology', 'Physiology', 33,
        'Questions from University, Zydus Medical College Dahod and GMERS Panchmahal (Godhra) papers, 2020–2025. Repeat counts are careful estimates (±1).',
        pu,
        [('Top 20 long answers', 'Across all units', ranking(P, '### MOST REPEATED LONG')),
         ('Top 30 short answers', 'Across all units', ranking(P, '### MOST REPEATED SHORT'))],
        card('list', 'Papers', 'Paper inventory', '33 papers scanned', inv)
        + card('list', 'Notes', 'Quality check report', 'What was verified and what to double-check', qhtml))

    plist = [l[2:] for l in section(B, r'\*\*PAPERS SCANNED:', r'\Z').split('\n') if l.startswith('- ')]
    b_html = subject('biochemistry', 'Biochemistry', len(plist),
        'Questions from University papers and the prelims of GMERS Godhra and Zydus, 2021–2025.',
        bu,
        [('Top 20 long answers', 'Across all units', ranking(B, '### TOP 20')),
         ('Top 30 short answers', 'Across all units', ranking(B, '### TOP 30'))],
        card('list', 'Papers', 'Papers scanned', f'{len(plist)} papers', '<ul class="plain">' + ''.join(f'<li>{inline(p)}</li>' for p in plist) + '</ul>'))

    allu = au + pu + bu
    nq = sum(len(g[2]) for u in allu for g in u['groups'])
    page = (Path(__file__).with_name('mercury_template.html')).read_text(encoding='utf-8')
    font = base64.b64encode((ROOT / 'fonts' / 'inter.woff2').read_bytes()).decode()
    for k, v in {'FONT': font, 'NQ': f'{nq:,}', 'NP': str(62 + 33 + len(plist)), 'NU': str(len(allu)), 'HOT': str(HOT),
                 'SUBJECTS': a_html + p_html + b_html}.items():
        page = page.replace('{{' + k + '}}', v)
    (ROOT / 'mercury.html').write_text(page, encoding='utf-8')
    print(f'total {nq} questions, {len(page) // 1024} KB')


if __name__ == '__main__':
    if len(sys.argv) != 4:
        raise SystemExit(__doc__)
    main(*sys.argv[1:])
