#!/usr/bin/env python3
"""Build 3rd-year-scroll/ : the scroll-driven version of the 3rd year site.

  python3 tools/make_scroll_3rd_year.py

Questions and explorer logic come from 3rd-year/index.html, so run this again
after that page changes. The look, story and scroll code are in scroll_3rd_year.html.
"""
import json, re
from html import escape
from pathlib import Path

import make_art_3rd_year as art
from make_art_3rd_year import put

ROOT = Path(__file__).resolve().parent.parent
SCENES = {  # name, main drawing, its scale, satellites (drawing, x, y, scale, turn) on an 800 x 800 field, floor
    'ophthal': ('Ophthalmology', art.eyeball, 2.9, ((art.snellen, 690, 130, .95, 8), (art.glasses, 120, 110, .95, -10), (art.ophthalmoscope, 110, 670, .95, 14), (art.fundus, 690, 675, .95, 0)), art.lens_rays),
    'fmt': ('Forensic Medicine', art.shot_skull, 2.7, ((art.fingerprint, 110, 130, 1.1, -10), (art.scales, 690, 130, .95, 0), (art.dagger, 120, 690, 1, -24), (art.poison, 690, 670, .95, 8)), art.evidence),
    'psm': ('Community Medicine', art.family, 2.8, ((art.mosquito, 110, 120, 1, 0), (art.virus, 690, 120, 1, 0), (art.syringe, 110, 690, 1, -24), (art.tap, 700, 690, .9, 0)), art.village),
    'ent': ('ENT', art.ear, 2.7, ((art.inner_ear, 120, 130, 1, 0), (art.fork, 690, 130, .95, 14), (art.otoscope, 110, 670, .95, 6), (art.throat, 690, 680, .95, 0)), art.sound),
}


def drawing(key):
    _, main, k, around, _ = SCENES[key]
    return put(main(), 400, 400, k, 0, 3.6) + ''.join(put(f(), x, y, s, r, 2.6) for f, x, y, s, r in around)


def scene(key, d):
    name, *_, floor = SCENES[key]
    years = [p['y'] for p in d['papers'] if p['y']]
    # same order as "Most repeated": papers asked, then newest
    when = {p['id']: p['y'] * 100 + p['mo'] for p in d['papers']}
    top = sorted(d['q'], key=lambda q: (-len(q['p']), -max(when[p] for p in q['p'])))[:3]
    rows = ''.join(f'<li><b>{len(q["p"])}</b><span>{escape(q["t"])}</span></li>' for q in top)
    return (f'<div class="sc"><svg class="art" viewBox="0 0 800 800" aria-hidden="true">{drawing(key)}</svg>'
            f'<div class="say"><h2>{name}</h2><p>{len(d["q"])} questions, {len(d["papers"])} papers, {min(years)} to {max(years)}. Asked in the most papers:</p>'
            f'<ol>{rows}</ol><button class="go" data-sub="{key}" data-view="overview">Open {name}</button></div>'
            f'<svg class="strip" viewBox="0 0 1600 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true">{floor(1600, 100)}</svg></div>')


def between(s, a, b):
    i = s.index(a) + len(a)
    return s[i:s.index(b, i)]


def swap(s, a, b):
    if s.count(a) != 1:
        raise SystemExit(f'expected once, found {s.count(a)} times: {a[:70]!r}')
    return s.replace(a, b)


def main():
    page = (ROOT / '3rd-year/index.html').read_text(encoding='utf-8')
    look = (ROOT / 'tools/scroll_3rd_year.html').read_text(encoding='utf-8')
    data = {k: json.loads(between(page, f'id="data-{k}">', '</script>')) for k in SCENES}
    papers = [p for d in data.values() for p in d['papers']]
    years = [p['y'] for p in papers if p['y']]

    css = swap(between(look, '<style>\n', '</style>'), '/*BASE*/', '*{box-sizing' + between(page, '\n*{box-sizing', '/* art: '))
    story = between(look, '<!--STORY-->\n', '<!--SCRIPT-->')
    for a, b in (('@@Q@@', f'{sum(len(d["q"]) for d in data.values()):,}'), ('@@P@@', str(len(papers))), ('@@Y@@', f'{min(years)} to {max(years)}'),
                 ('@@SCENES@@', '\n'.join(scene(k, d) for k, d in data.items()))):
        story = swap(story, a, b)

    face = '@font-face{font-family:Inter;'
    page = swap(page, face, '@font-face{font-family:Archivo;src:url(fonts/archivo.woff2) format("woff2");font-weight:100 900;font-stretch:62% 125%;font-display:swap}\n' + face)
    page = swap(page, between(page, 'font-display:swap}\n/* LOOK', '</style>'), '@@')
    page = swap(page, '/* LOOK@@', css)
    page = swap(page, '<header class="band">', story + '<header class="band">')
    page = swap(page, between(page, '<p class="brand">', '</p>'), '3rd Year PYQ')
    for k in SCENES:
        page = re.sub(rf'(<button class="sb" data-sub="{k}".*?)(</button>)', lambda m: f'{m[1]}<svg viewBox="-100 -100 200 200" aria-hidden="true">{SCENES[k][1]()}</svg>{m[2]}', page, count=1)
    page = swap(page, 'name="theme-color" content="#7cc4f2"', 'name="theme-color" content="#0a1428"')
    page = swap(page, between(page, 'const BAND={', '};'), ','.join(f"{k}:'#0a1428'" for k in SCENES))
    page = swap(page, between(page, "matches) return;\n  [", '].forEach'), ','.join(["'#ffd43b'", "'#10203c'"] * 5))
    page = swap(page, '</body>', between(look, '<!--SCRIPT-->\n', '</script>') + '</script>\n</body>')

    for k in SCENES:  # the questions must arrive untouched
        assert json.loads(between(page, f'id="data-{k}">', '</script>')) == data[k]
    (ROOT / '3rd-year-scroll/index.html').write_text(page, encoding='utf-8')
    print(f'3rd-year-scroll/index.html: {len(page) // 1024} KB')


if __name__ == '__main__':
    main()
