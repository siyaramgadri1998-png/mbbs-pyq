#!/usr/bin/env python3
"""Draw the subject backgrounds of 1st-year/ and write them into its index.html.

  python3 tools/make_art_1st_year.py

Everything is line art made here in code, so there are no image files to load
and the backgrounds work offline. Each drawing is used as a CSS mask, so it
takes the subject colour by itself, in light and dark mode.
"""
import math, re
from pathlib import Path
from urllib.parse import quote

PAGE = Path(__file__).resolve().parent.parent / '1st-year' / 'index.html'
n = lambda v: f'{v:.1f}'.rstrip('0').rstrip('.')
P = lambda d: f'<path d="{d}"/>'
C = lambda x, y, r: f'<circle cx="{n(x)}" cy="{n(y)}" r="{n(r)}"/>'
E = lambda x, y, a, b, t=0: f'<ellipse cx="{n(x)}" cy="{n(y)}" rx="{n(a)}" ry="{n(b)}"' + (f' transform="rotate({n(t)} {n(x)} {n(y)})"' if t else '') + '/>'
line = lambda pts: 'M' + 'L'.join(f'{n(x)},{n(y)}' for x, y in pts)


def text(x, y, s, size=17):
    return f'<text x="{x}" y="{y}" font-size="{size}">{s}</text>'


def capsule(x, y, ang, length, w):
    """A small long-bone or myelin segment starting at x,y."""
    c, s = math.cos(ang), math.sin(ang)
    a = math.degrees(ang)
    return (f'<rect x="{n(x)}" y="{n(y - w / 2)}" width="{n(length)}" height="{n(w)}" rx="{n(w / 2)}" '
            f'transform="rotate({n(a)} {n(x)} {n(y)})"/>'), x + c * (length + 3), y + s * (length + 3)


# ---- Anatomy ----
def bone(broken=False):
    out = P('M-70,-9C-30,-6 30,-6 70,-9C74,-26 96,-28 98,-12C112,-10 112,10 98,12C96,28 74,26 70,9C30,6 -30,6 -70,9C-74,26 -96,28 -98,12C-112,10 -112,-10 -98,-12C-96,-28 -74,-26 -70,-9Z')
    return out + (P('M-6,-8L4,-3L-5,2L5,8') + P('M-4,-24L-8,-34M10,-24L16,-33M-4,24L-8,34M10,24L16,33') if broken else P('M-52,-2H-20M24,2H50'))


def skull():
    teeth = ''.join(f'M{x},50V64' for x in range(-20, 21, 8))
    return (P('M-52,18C-72,-14 -66,-84 0,-86C66,-84 72,-14 52,18C50,30 40,32 38,44C36,54 32,57 26,57H-26C-32,57 -36,54 -38,44C-40,32 -50,30 -52,18Z')
            + P('M-40,-2C-40,-18 -12,-18 -9,-4C-7,14 -20,20 -30,16C-38,13 -40,8 -40,-2Z') + P('M40,-2C40,-18 12,-18 9,-4C7,14 20,20 30,16C38,13 40,8 40,-2Z')
            + P('M0,14L-9,32Q0,38 9,32Z') + P(teeth) + P('M-46,34C-46,70 -30,92 0,92C30,92 46,70 46,34M-26,64H26') + P('M-30,-66Q0,-54 30,-66'))


def heart():
    return (P('M-34,-20C-64,4 -52,58 20,92C58,66 64,14 42,-14C34,-26 18,-30 6,-24C-6,-32 -22,-32 -34,-20Z')
            + P('M-34,-20V-74M-18,-29V-74') + P('M-6,-29C-10,-78 52,-84 50,-34M10,-26C10,-54 34,-58 34,-30M34,-24V-40')
            + P('M8,-71V-88M18,-73V-90M30,-73V-88') + P('M50,-34L68,-44M46,-20L70,-28')
            + P('M8,-22C-6,10 2,44 18,84M1,14C-14,22 -22,34 -26,48M3,34C16,38 28,36 38,28M8,58C16,58 22,56 28,52'))


def ribs():
    out = P('M-7,-78H7L5,30L0,44L-5,30Z') + P('M-7,-74C-30,-90 -56,-88 -74,-80M7,-74C30,-90 56,-88 74,-80')
    for i in range(7):
        y, w = -62 + i * 14, 44 + 8 * math.sin((i + 1) / 7 * 2.6) * 3
        d = 22 + i * 3.4
        for s in (-1, 1):
            out += P(f'M{s * 6},{n(y)}C{n(s * w * .5)},{n(y - 12)} {n(s * w * 1.1)},{n(y - 4)} {n(s * w)},{n(y + d)}')
    return out


def hand():
    out = ''
    for ang, base, bones in ((-158, (-26, 34), (30, 26, 20)), (-112, (-15, 26), (46, 30, 20, 13)), (-94, (-3, 23), (48, 33, 22, 14)),
                             (-77, (9, 25), (45, 30, 20, 13)), (-59, (20, 30), (40, 24, 16, 11))):
        x, y = base
        for k, l in enumerate(bones):
            seg, x, y = capsule(x, y, math.radians(ang), l, 10 - k * 1.2)
            out += seg
    for x, y in ((-20, 46), (-8, 40), (5, 41), (17, 46), (-14, 58), (-1, 55), (12, 58)):
        out += E(x, y, 6.5, 6)
    return out + P('M-22,70C-18,66 -6,66 -3,71L-6,110H-18ZM2,70C5,66 15,66 18,71L14,110H5Z')


def spine(w, y0):
    out, k = '', int(w / 46)
    for i in range(k):
        x = i * 46 + 20
        y, sl = y0 + 20 * math.sin(i / 3.4), math.degrees(math.atan(20 / 3.4 / 46 * math.cos(i / 3.4)))
        out += (f'<g transform="translate({n(x)} {n(y)}) rotate({n(sl)})"><path d="M-16,-13Q0,-9 16,-13Q12,0 16,13Q0,9 -16,13Q-12,0 -16,-13Z"/>'
                '<path d="M-8,-12C-10,-20 -4,-24 0,-22C6,-26 14,-40 20,-42C24,-40 16,-24 10,-12"/><path d="M20,-9V9"/></g>')
    return out


# ---- Physiology ----
def ecg(w, y, beat=190, h=1.0):
    d, x = f'M0,{n(y)}', 0
    while x < w:
        for a, b in ((34, 0),):
            d += f'H{n(x + a)}'
        d += (f'q9,{n(-13 * h)} 18,0h12l5,{n(9 * h)}l10,{n(-84 * h)}l11,{n(108 * h)}l7,{n(-33 * h)}h16q15,{n(-24 * h)} 30,0')
        x += beat
    return P(d + f'H{n(w)}')


def neuron():
    out = P('M-86,-14C-78,-20 -84,-40 -98,-54M-91,-46L-108,-44M-88,-36L-80,-56M-72,-21C-66,-36 -58,-46 -44,-54M-60,-42L-62,-60M-92,2C-108,4 -116,12 -132,10M-114,9L-124,24M-114,9L-126,-4M-82,18C-84,34 -94,42 -98,58M-90,40L-106,44M-92,44L-80,58M-66,18C-60,30 -52,36 -46,52M-55,34L-38,36')
    out += P('M-86,-14Q-79,-20 -72,-21Q-60,-14 -50,-3V6Q-58,12 -66,18Q-74,14 -82,18Q-86,8 -92,2Q-88,-6 -86,-14Z') + C(-73, 0, 7)
    x = -50
    for _ in range(4):
        out += f'<path d="M{x},1.5h8"/><rect x="{x + 8}" y="-7" width="32" height="17" rx="8.500"/>'
        x += 40
    return out + P(f'M{x},1.500h10M{x + 10},1.500C{x + 20},-6 {x + 22},-22 {x + 34},-26M{x + 10},1.500C{x + 22},2 {x + 28},0 {x + 40},2M{x + 10},1.500C{x + 20},8 {x + 22},24 {x + 34},28') + C(x + 38, -27, 4) + C(x + 44, 2, 4) + C(x + 38, 30, 4)


def lungs():
    out = P('M-8,-92V-44C-8,-34 -22,-30 -30,-22M8,-92V-44C8,-34 22,-30 30,-22M0,-34C-6,-26 -14,-24 -22,-14M0,-34C6,-26 14,-24 22,-14') + ''.join(P(f'M-8,{y}H8') for y in range(-84, -46, 10))
    for s in (-1, 1):
        out += P(f'M{s * 16},-50C{s * 30},-78 {s * 50},-66 {s * 62},-34C{s * 78},4 {s * 82},44 {s * 76},74C{s * 60},70 {s * 40},58 {s * 18},62C{s * 12},40 {s * 12},14 {s * 18},-4')
        out += P(f'M{s * 30},-22C{s * 40},-26 {s * 46},-34 {s * 48},-42M{s * 30},-22C{s * 40},-10 {s * 54},-6 {s * 62},0M{s * 34},-16C{s * 36},6 {s * 40},24 {s * 54},42M{s * 38},8C{s * 32},18 {s * 30},28 {s * 30},40M{s * 48},-8L{s * 56},-18M{s * 45},28L{s * 62},24')
    return out


def nephron():
    return (P('M-40,-56A26,26 0 1 0 -40,-34') + P('M-58,-60C-46,-66 -44,-52 -54,-52C-66,-50 -72,-40 -60,-38C-48,-36 -42,-44 -50,-46C-62,-46 -78,-52 -70,-60C-66,-64 -62,-62 -58,-60M-88,-72L-68,-60M-90,-26L-70,-38')
            + P('M-40,-45C-24,-45 -26,-70 -12,-70C2,-70 -6,-44 6,-44C18,-44 12,-68 24,-66C38,-62 22,-34 14,-24C8,-14 8,0 8,20V74C8,92 28,92 28,74V10C28,-10 34,-20 44,-26C56,-34 46,-50 58,-52C70,-52 64,-32 78,-32')
            + P('M78,-84V96M92,-84V96M78,-32H79') + P('M8,-6H28M8,16H28M8,38H28'))


def thyroid():
    out = P('M-10,-20C-22,-54 -44,-60 -52,-36C-60,-6 -50,34 -32,42C-18,46 -16,26 -10,18H10C16,26 18,46 32,42C50,34 60,-6 52,-36C44,-60 22,-54 10,-20Z')
    return out + P('M-16,-24V-84M16,-24V-84M-16,46V84M16,46V84') + ''.join(P(f'M-16,{y}Q0,{y + 6} 16,{y}') for y in (-76, -62, -48, -34, 54, 68, 80)) + P('M-40,-24C-34,-16 -40,0 -34,14M40,-24C34,-16 40,0 34,14')


# ---- Biochemistry ----
def dna(w, y, amp=46, wave=260):
    a = [(x, y + amp * math.sin(2 * math.pi * x / wave)) for x in range(0, w + 1, 10)]
    b = [(x, 2 * y - v) for x, v in a]
    rungs = ''
    for x in range(0, w + 1, 20):
        v = amp * math.sin(2 * math.pi * x / wave)
        if abs(v) > 9:
            rungs += f'M{x},{n(y - v)}V{n(y - v * .12)}M{x},{n(y + v * .12)}V{n(y + v)}'
    return P(line(a)) + P(line(b)) + P(rungs)


def poly(x, y, r, k, rot=0):
    return [(x + r * math.cos(math.radians(rot + 360 / k * i)), y + r * math.sin(math.radians(rot + 360 / k * i))) for i in range(k)]


def glucose():
    return (P('M34,-12L52,0L30,34H-30L-52,0L-30,-34H18') + text(28, -28, 'O') + P('M-30,-34V-52M-30,34V54M30,34V54M-52,0V-20M-52,0V20M52,0V20M-30,34V14M30,34V14')
            + text(-30, -58, 'CH₂OH', 15) + text(-30, 72, 'H', 15) + text(-24, 8, 'OH', 12) + text(30, 72, 'OH', 15) + text(-68, 38, 'HO', 15) + text(64, 38, 'OH', 15))


def purine():
    """Adenine, with its four ring nitrogens."""
    c4, n3, c2, n1, c6, c5 = poly(-18, 0, 34, 6, 30)
    n7, c8, n9 = (c5[0] + 32, c5[1] - 10), (c5[0] + 52, 0), (c4[0] + 32, c4[1] + 10)
    label = {n1: 'N', n3: 'N', n7: 'N', n9: 'NH'}
    out = ''
    for a, b, double in ((c6, n1, 1), (n1, c2, 0), (c2, n3, 1), (n3, c4, 0), (c4, c5, 1), (c5, c6, 0), (c5, n7, 0), (n7, c8, 1), (c8, n9, 0), (n9, c4, 0)):
        L = math.dist(a, b)
        ux, uy = (b[0] - a[0]) / L, (b[1] - a[1]) / L
        s, e = 11 if a in label else 0, L - (11 if b in label else 0)
        out += P(line([(a[0] + ux * s, a[1] + uy * s), (a[0] + ux * e, a[1] + uy * e)]))
        if double:  # second line on the inner side of its ring
            cx = -18 if n7 not in (a, b) else c5[0] + 24
            k = 6 if (cx - a[0]) * -uy + (0 - a[1]) * ux > 0 else -6
            s, e = max(s, 5), min(e, L - 5)
            out += P(line([(a[0] + ux * s - uy * k, a[1] + uy * s + ux * k), (a[0] + ux * e - uy * k, a[1] + uy * e + ux * k)]))
    out += ''.join(text(n(x), n(y + 5.5), t, 15) for (x, y), t in label.items())
    return out + P(f'M{n(c6[0])},{n(c6[1])}V-52') + text(-18, -58, 'NH₂', 15)


def tube():
    return P('M-15,-74H15M-11,-74V56A11,11 0 0 0 11,56V-74M-11,-14H11') + C(-3, 10, 3) + C(4, 28, 4) + C(-2, 44, 2.5) + P('M3,-50H11M3,-34H11')


def flask():
    return P('M-16,-74H16M-10,-74V-30L-50,46C-54,58 -48,66 -38,66H38C48,66 54,58 50,46L10,-30V-74M-32,12H32') + C(-14, 36, 6) + C(12, 44, 4) + C(6, 24, 3) + P('M10,-54H2M10,-42H2')


def cells():
    """Round red cells and sickle cells."""
    return (C(-46, -22, 25) + E(-46, -22, 11, 11) + C(40, 40, 25) + C(40, 40, 11) + P('M-2,-52C36,-50 60,-26 66,6C46,-18 24,-28 -2,-30C-10,-34 -10,-48 -2,-52Z')
            + P('M-70,52C-52,22 -22,12 4,20C-18,28 -34,42 -46,64C-54,74 -72,66 -70,52Z'))


def atp():
    out = P('M-104,0H-92M-44,0H-32M-4,0H8M36,0H48') + P(line(poly(-68, 0, 24, 5, -90)) + 'Z')
    return out + ''.join(C(x, 0, 14) + text(x, 6, 'P', 16) for x in (-18, 22, 62))


def put(art, x, y, s=1.0, rot=0, sw=2.6):
    return f'<g transform="translate({x} {y}) rotate({rot}) scale({s})" stroke-width="{n(sw / s)}">{art}</g>'


def svg(w, h, body):
    s = (f'<svg xmlns="http://www.w3.org/2000/svg" width="{w}" height="{h}" viewBox="0 0 {w} {h}" fill="none" stroke="#000" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round">'
         f'<style>text{{fill:#000;stroke:none;font-family:Inter,Arial,sans-serif;font-weight:700;text-anchor:middle}}</style>{body}</svg>')
    return 'url("data:image/svg+xml,' + quote(s, safe=" /:=;,.()'-") + '")'


def tile(arts):
    """Eight drawings spread over a repeating 720 x 720 square."""
    spots = ((110, 110, -12), (350, 90, 10), (600, 130, -8), (220, 320, 14), (480, 330, -14), (100, 540, 8), (350, 570, -10), (610, 560, 12))
    return svg(720, 720, ''.join(put(a, x, y, s, r, 2.2) for (a, s), (x, y, r) in zip(arts, spots)))


ART = {
    'anat': {
        'band': svg(1600, 240, spine(1600, 196) + put(skull(), 1240, 92, .92) + put(heart(), 1450, 96, .9) + put(ribs(), 1035, 100, .98) + put(hand(), 830, 112, .84) + put(bone(), 610, 78, 1, -14) + put(bone(True), 360, 84, 1, 12) + put(skull(), 130, 88, .8, -8)),
        'hero': svg(620, 260, put(ribs(), 115, 140, 1.25) + put(skull(), 325, 122, 1.2) + put(heart(), 530, 134, 1.2)),
        'tile': tile(((skull(), .8), (bone(), .8), (heart(), .8), (hand(), .8), (ribs(), .85), (heart(), .7), (bone(True), .8), (skull(), .75)))},
    'physio': {
        'band': svg(1600, 240, ecg(1600, 188, 200, .8) + put(lungs(), 1240, 92, .86) + put(neuron(), 1460, 70, .85, -6) + put(nephron(), 1030, 88, .78) + put(thyroid(), 830, 92, .8) + put(neuron(), 590, 76, .95, 8) + put(lungs(), 350, 90, .8) + put(nephron(), 130, 88, .74)),
        'hero': svg(620, 260, put(lungs(), 105, 135, 1.2) + put(nephron(), 325, 132, 1.12) + put(thyroid(), 535, 132, 1.12)),
        'tile': tile(((lungs(), .85), (neuron(), .75), (nephron(), .8), (ecg(200, 0, 200, .9), .9), (thyroid(), .8), (neuron(), .7), (lungs(), .75), (nephron(), .75)))},
    'biochem': {
        'band': svg(1600, 240, dna(1600, 180, 38, 250) + put(glucose(), 1240, 82, .95) + put(flask(), 1450, 78, .9, 6) + put(purine(), 1040, 84, .95) + put(cells(), 830, 76, .9) + put(tube(), 670, 78, .85, 14) + put(atp(), 470, 70, .95, -6) + put(glucose(), 230, 80, .85) + put(tube(), 70, 80, .85, -10)),
        'hero': svg(620, 260, put(glucose(), 105, 128, 1.2) + put(flask(), 320, 134, 1.3) + put(cells(), 525, 128, 1.12)),
        'tile': tile(((glucose(), .85), (tube(), .85), (cells(), .85), (dna(200, 0, 26, 130), .9), (purine(), .95), (flask(), .85), (atp(), .8), (glucose(), .75)))},
}


def main():
    css = '/* art: made by tools/make_art_1st_year.py */\n' + ''.join(
        f"{'body' if k == 'anat' else f'body[data-s={k}]'}{{" + ''.join(f'--{p}-art:{u};' for p, u in v.items()) + '}\n' for k, v in ART.items()) + '/* art end */\n'
    html = PAGE.read_text(encoding='utf-8')
    html, k = re.subn(r'/\* art: .*?/\* art end \*/\n', lambda _: css, html, flags=re.S)
    if k != 1:
        raise SystemExit('art block not found')
    PAGE.write_text(html, encoding='utf-8')
    print(f'backgrounds: {len(css) // 1024} KB')


if __name__ == '__main__':
    main()
