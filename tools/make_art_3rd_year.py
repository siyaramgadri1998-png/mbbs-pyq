#!/usr/bin/env python3
"""Draw the subject backgrounds of 3rd-year/ and write them into its index.html.

  python3 tools/make_art_3rd_year.py

Same method as make_art_1st_year.py, whose helpers it uses: line art made in
code, used as CSS masks, so each drawing takes its subject's colour by itself.
"""
import math, re
from pathlib import Path

from make_art_1st_year import C, E, P, line, n, put, skull, svg, text, tile

PAGE = Path(__file__).resolve().parent.parent / '3rd-year' / 'index.html'
R = lambda x, y, w, h, r=0: f'<rect x="{n(x)}" y="{n(y)}" width="{n(w)}" height="{n(h)}" rx="{n(r)}"/>'
at = lambda a, r, x=0, y=0: (x + r * math.cos(math.radians(a)), y + r * math.sin(math.radians(a)))


def arc(r, a, b, x=0, y=0):
    """Arc of a circle from angle a to b, in degrees, clockwise."""
    (x1, y1), (x2, y2) = at(a, r, x, y), at(b, r, x, y)
    return f'M{n(x1)},{n(y1)}A{n(r)},{n(r)} 0 {int((b - a) % 360 > 180)} 1 {n(x2)},{n(y2)}'


def spokes(r1, r2, k, x=0, y=0, rot=0):
    return ''.join(line([at(rot + 360 / k * i, r1, x, y), at(rot + 360 / k * i, r2, x, y)]) for i in range(k))


# ---- Ophthalmology ----
def eyeball():
    """Section of the eye: cornea, iris, lens, retina and optic nerve."""
    return (P(arc(68, 210, 8) + 'L98,20') + P(arc(68, 28, 150) + 'M60,32L92,44') + P(arc(60, 222, 6) + arc(60, 30, 138))
            + P('M-59,-34Q-98,0 -59,34') + P('M-52,-31L-49,-12M-52,31L-49,12') + E(-36, 0, 9, 18) + P('M-38,-18L-43,-38M-38,18L-43,38')
            + P('M56,18C44,8 38,-6 42,-26M49,6C36,4 26,-4 18,-16M54,24C44,28 34,38 32,50M46,28C34,28 24,32 14,42')
            + P('M95,28L70,19'))


def eye():
    rays = spokes(15, 25, 16)
    lashes = ''.join(f'M{x},{y}L{n(x * 1.17)},{y - 16}' for x, y in ((-66, -21), (-46, -34), (-24, -42), (0, -45), (24, -42), (46, -34), (66, -21)))
    return (P('M-90,4C-60,-58 60,-58 90,4C58,52 -58,52 -90,4Z') + C(0, 0, 31) + P(arc(12, -30, 250)) + P(rays) + C(7, -8, 4) + P(lashes)
            + P('M-52,42Q0,62 52,42') + P('M-82,2Q-76,-2 -73,6'))


def snellen():
    out = R(-50, -90, 100, 180, 8) + P('M-36,37H36M0,-90V-100')
    for y, size, row in ((-42, 48, 'E'), (-10, 28, 'F P'), (12, 20, 'T O Z'), (31, 15, 'L P E D'), (55, 13, 'P E C F D'), (72, 10, 'E D F C Z P')):
        out += text(0, y, row, size)
    return out


def glasses():
    return (P('M-88,-14C-88,-30 -20,-32 -16,-14C-12,12 -24,34 -50,34C-78,34 -88,12 -88,-14Z') + P('M88,-14C88,-30 20,-32 16,-14C12,12 24,34 50,34C78,34 88,12 88,-14Z')
            + P('M-16,-12Q0,-24 16,-12M-88,-14L-100,-20M88,-14L100,-20') + P('M-72,-4L-58,-18M-70,10L-44,-16M32,-4L46,-18M34,10L60,-16'))


def fundus():
    """Retina as seen in the ophthalmoscope: disc, vessels and macula."""
    return (C(0, 0, 76) + C(26, 0, 13) + C(26, 0, 6) + C(-24, 4, 3) + P(arc(11, 0, 300, -24, 4))
            + P('M24,-12C20,-40 -8,-50 -44,-44M12,-37C8,-50 -2,-58 -14,-62M-10,-47C-24,-38 -36,-30 -54,-28')
            + P('M24,12C20,40 -8,50 -44,46M12,37C8,50 -2,58 -14,64M-10,48C-24,38 -36,32 -52,32')
            + P('M30,-12C34,-32 44,-42 54,-44M35,-27C32,-42 32,-50 36,-58M30,12C34,32 44,42 54,44M35,27C32,42 32,50 36,58'))


def ophthalmoscope():
    return (P('M-20,-84H20C28,-84 30,-76 30,-66C30,-44 18,-32 10,-26H-10C-18,-32 -30,-44 -30,-66C-30,-76 -28,-84 -20,-84Z') + C(0, -62, 11) + C(0, -62, 4)
            + P('M30,-60H36V-48H26') + P('M-8,-26V-14H8V-26') + P('M-13,-14H13L15,78C15,90 -15,90 -15,78Z') + P('M-13,2H13M-6,16V66M0,16V66M6,16V66') + P('M-40,-70L-58,-78M-42,-60H-62M-40,-50L-58,-42'))


def dropper():
    return (P('M-22,-14H22V62C22,72 16,76 10,76H-10C-16,76 -22,72 -22,62Z') + P('M-15,-14V-28H15V-14M-9,-28L-4,-56H4L9,-28') + R(-22, 8, 44, 36)
            + P('M-13,26C-6,14 6,14 13,26C6,38 -6,38 -13,26Z') + C(0, 26, 3.5) + P('M0,-92C-9,-80 -9,-70 0,-70C9,-70 9,-80 0,-92Z'))


def lens_rays(w, y, step=200):
    """Light rays meeting and crossing behind a row of lenses."""
    out = ''
    for x in range(0, w, step):
        h = step / 2
        out += P(f'M{x},{y - 30}Q{x + 15},{y} {x},{y + 30}Q{x - 15},{y} {x},{y - 30}Z')
        out += P(''.join(f'M{x + 9},{n(y + k)}L{n(x + h)},{y}L{n(x + step - 9)},{n(y - k)}' for k in (-17, 17)) + f'M{x + 9},{y}H{x + step - 9}')
    return out


# ---- Forensic medicine ----
def fingerprint():
    out = P('M0,-4V26')
    for i, r in enumerate((9, 18, 27, 36, 45, 54)):
        low = 62 * math.sqrt(1 - (r / 66) ** 2)
        top = -8 - r * 1.15
        a, b = low - (i % 2) * 12, low - ((i + 1) % 2) * 14
        out += P(f'M{-r},{n(a)}V-6C{-r},{n(top)} {r},{n(top)} {r},-6V{n(b)}')
    out += P('M0,38V62') + P('M-50,-46C-30,-76 30,-76 50,-46')
    return out


def scales():
    pan = lambda x, y: P(f'M{x},{y}L{x - 26},{y + 58}M{x},{y}L{x + 26},{y + 58}M{x - 32},{y + 58}H{x + 32}C{x + 28},{y + 80} {x - 28},{y + 80} {x - 32},{y + 58}Z')
    return (C(0, -78, 7) + P('M-66,-46C-40,-68 -20,-52 0,-62C20,-72 40,-56 66,-66') + P('M-4,-71V68M4,-71V68') + P('M-20,68H20L28,82H-28Z') + pan(-66, -46) + pan(66, -66))


def shot_skull():
    return skull() + C(22, -40, 6) + P('M27,-45L36,-54M29,-39L42,-38M18,-46L12,-55M17,-36L8,-30')


def magnifier():
    return (C(-16, -18, 56) + C(-16, -18, 48) + put(fingerprint(), -16, -16, .5) + P('M25,21L34,30M22,24L31,33') + P('M30,36C28,32 34,26 38,28L84,72C92,80 80,92 72,84Z'))


def microscope():
    return (P('M-34,-78L-14,-86L-8,-72L-28,-64ZM-27,-63L-4,-6L14,-14L-9,-71M1,-8L6,6L16,2L11,-12')
            + P('M2,-44C44,-44 62,0 44,42C38,54 30,62 22,66M8,-31C32,-28 44,4 32,34C28,44 22,50 14,54H6') + P('M-34,26H26V34H-34ZM-22,26V20H-4V26')
            + C(38, 22, 8) + P('M6,34V54M-46,82C-46,70 -38,66 -28,66H40C52,66 58,72 58,82Z'))


def poison():
    return (P('M-13,-88H13V-72H-13ZM-9,-72V-54C-9,-44 -38,-42 -38,-20V72C-38,80 -34,84 -26,84H26C34,84 38,80 38,72V-20C38,-42 9,-44 9,-54V-72') + R(-30, -16, 60, 78, 4)
            + P('M-15,14C-19,-14 19,-14 15,14L9,18V25H-9V18Z') + C(-6.500, 8, 3.5) + C(6.500, 8, 3.5) + P('M-3,25V19M3,25V19') + P('M-20,31L20,41M20,31L-20,41') + text(0, 56, 'POISON', 12))


def dagger():
    return (P('M-28,-8L62,-9C80,-8 92,-2 98,4C70,12 20,10 -28,9Z') + P('M-18,1H60') + P('M-36,-22C-28,-24 -28,24 -36,22C-42,20 -42,-20 -36,-22Z') + P('M-40,-9H-82C-96,-10 -96,11 -82,10H-40') + C(-54, 0, 3) + C(-74, 0, 3)
            + P('M64,20C57,30 58,38 64,38C70,38 71,30 64,20ZM84,18C79,26 80,32 84,32C88,32 89,26 84,18Z'))


def cuffs():
    ring = lambda x, s: C(x, 14, 34) + C(x, 14, 26) + R(x - s * 6 - 10, -34, 20, 16, 3)
    return ring(-52, 1) + ring(52, -1) + ''.join(E(x, -44 - 12 * math.cos(x / 28), 9.5, 5.5, x * .7) for x in (-38, -23, -8, 8, 23, 38)) + P('M-46,-28V-23M46,-28V-23')


def cartridge():
    return P('M-15,-8C-15,-42 -6,-62 0,-68C6,-62 15,-42 15,-8Z') + P('M-17,-8H17V50H-17ZM-13,50V56H13V50M-19,56H19V64H-19Z') + P('M-9,2V38')


def footprint():
    out = P('M-13,-22C-24,-6 -13,14 -14,34C-16,58 16,62 17,36C18,16 30,-2 21,-20C12,-34 -4,-34 -13,-22Z')
    return out + E(-14, -46, 9, 11, -8) + E(3, -51, 5.5, 7) + E(15, -48, 5, 6.5, 8) + E(25, -41, 4.5, 6, 14) + E(32, -31, 4, 5.5, 22)


def evidence(w, y):
    """Scale used in crime-scene photographs, with a trail of footprints above."""
    ticks = ''.join(f'M{x},{y}v{26 if x % 100 == 0 else 18 if x % 50 == 0 else 10}' for x in range(10, w, 10))
    out = P(f'M0,{y}H{w}M0,{y + 48}H{w}') + P(ticks) + ''.join(text(x, y + 43, x // 100, 16) for x in range(100, w, 100))
    return out + ''.join(put(footprint() if i % 2 else f'<g transform="scale(-1 1)">{footprint()}</g>', x, y - 13 - (i % 2) * 7, .22, 90) for i, x in enumerate(range(30, w, 44)))


# ---- Community medicine ----
def syringe():
    return (P('M-46,-13H40V13H-46ZM40,-7H52V7H40M52,0H96') + P('M-46,-20V20M-46,-4H-82M-46,4H-82M-82,-16V16') + P('M-14,-13V13M2,-13V-3M14,-13V-3M26,-13V-3'))


def vial():
    return P('M-15,-60H15V-44H-15ZM-10,-44V-34C-10,-28 -26,-26 -26,-12V50C-26,57 -22,60 -16,60H16C22,60 26,57 26,50V-12C26,-26 10,-28 10,-34V-44') + P('M-26,-4H26M-26,36H26') + text(0, 22, 'BCG', 18)


def mosquito():
    legs = ''.join(f'M{x},4L{x + a},-22L{x + b},56' for x, a, b in ((-20, -24, -40), (-12, -10, -22), (-2, 16, 10), (6, 34, 40)))
    return (C(-40, -4, 9) + P('M-47,2L-78,34M-46,-10C-54,-20 -64,-22 -74,-20M-42,-13C-46,-24 -54,-32 -64,-34') + E(-16, -6, 16, 11, 8)
            + P('M-3,-10C24,-14 62,4 82,28C54,28 20,16 -4,4') + P('M14,-9L10,8M30,-4L25,15M46,4L41,21M61,13L57,26')
            + P('M-14,-17C4,-52 46,-74 78,-68C76,-44 34,-20 -6,-15M-8,-20C16,-44 40,-56 66,-60') + P(legs))


def clinic():
    return (P('M-84,-10L0,-66L84,-10M-68,-20V62H68V-20M-94,62H94') + P('M-7,-44H7V-32H19V-18H7V-6H-7V-18H-19V-32H-7Z') + P('M-14,62V18H14V62M0,18V62') + R(-52, 14, 24, 22, 2) + R(28, 14, 24, 22, 2) + P('M-40,14V36M-52,25H-28M40,14V36M28,25H52'))


def family():
    man = lambda x, s: put(C(0, -66, 15) + P('M-24,14V-26C-24,-42 24,-42 24,-26V14M-12,-18V74H0V24M0,74H12V-18'), x, 0, s)
    woman = put(C(0, -62, 14) + P('M-14,-70C-24,-52 -18,-44 -14,-44M14,-70C24,-52 18,-44 14,-44') + P('M-14,-40H14L34,40H-34ZM-14,-40L-30,0M14,-40L30,0M-11,40V74M11,40V74'), 0, 0)
    child = put(C(0, -10, 12) + P('M-16,46V20C-16,8 16,8 16,20V46M-8,26V74H0V48M0,74H8V26'), 0, 0)
    return put(man(0, 1), -62, 0) + woman + put(child, 58, 0)


def virus():
    out = C(0, 0, 42) + C(-14, -12, 9) + C(16, 4, 7) + C(-8, 18, 6) + C(12, -22, 4)
    return out + P(spokes(42, 58, 12, rot=15)) + ''.join(C(*at(15 + 30 * i, 63), 5) for i in range(12))


def epicurve():
    """Epidemic curve."""
    bars = ''.join(R(-70 + i * 18, 54 - h, 14, h) for i, h in enumerate((10, 24, 46, 78, 92, 66, 38, 16)))
    return P('M-82,-70V54H86M-82,-66L-87,-58M-82,-66L-77,-58') + bars + P('M-64,34C-40,26 -28,-62 8,-62C40,-60 46,20 76,30')


def tap():
    return (P('M-88,-22H-20C-14,-22 -14,-30 -14,-34H14C14,-30 14,-22 22,-22H36C62,-22 70,-4 70,18H42C42,8 38,8 32,8H-88Z') + P('M-96,-30H-88V16H-96ZM36,18H76V26H36Z') + P('M-6,-34V-50M6,-34V-50M-34,-58C-34,-66 34,-66 34,-58C34,-50 -34,-50 -34,-58Z')
            + P('M56,40C42,60 44,76 56,76C68,76 70,60 56,40Z') + P('M50,64C50,69 53,71 56,71'))


def village(w, y):
    """A row of homes, trees and a health centre along the road."""
    hut = lambda x: P(f'M{x - 26},{y - 26}L{x},{y - 48}L{x + 26},{y - 26}M{x - 20},{y - 31}V{y}M{x + 20},{y - 31}V{y}M{x - 6},{y}V{y - 18}H{x + 6}V{y}')
    tree = lambda x: P(f'M{x},{y}V{y - 26}M{x},{y - 14}L{x + 7},{y - 22}') + P(f'M{x - 12},{y - 26}C{x - 26},{y - 30} {x - 18},{y - 50} {x - 8},{y - 46}C{x - 4},{y - 60} {x + 14},{y - 56} {x + 12},{y - 44}C{x + 24},{y - 40} {x + 18},{y - 24} {x + 8},{y - 26}Z')
    flats = lambda x: P(f'M{x - 18},{y}V{y - 58}H{x + 18}V{y}' + ''.join(f'M{x + a},{y - b}h7v8h-7z' for b in (50, 34, 18) for a in (-11, 4)))
    post = lambda x: P(f'M{x - 30},{y}V{y - 34}H{x + 30}V{y}M{x - 34},{y - 34}H{x + 34}M{x},{y - 34}V{y - 58}H{x + 18}V{y - 46}H{x}M{x - 4},{y - 28}h8v6h6v8h-6v6h-8v-6h-6v-8h6z')
    out = P(f'M0,{y}H{w}')
    for i, x in enumerate(range(40, w, 80)):
        out += (hut, tree, flats, hut, post, tree)[i % 6](x)
    return out


# ---- ENT ----
def ear():
    return (P('M-30,38C-34,20 -48,4 -48,-26C-48,-64 -22,-88 8,-88C40,-88 58,-62 56,-32C54,-4 34,8 30,34C26,62 14,88 -8,86C-26,84 -30,66 -30,38Z')
            + P('M-32,-14C-38,-48 -18,-72 8,-72C32,-72 42,-54 40,-34C38,-10 18,2 14,28') + P('M-14,-18C-16,-42 -4,-54 8,-54C24,-52 26,-36 18,-22C10,-8 -2,-4 2,14C6,30 -8,42 -20,32') + P('M-32,8C-22,2 -14,10 -18,20'))


def inner_ear():
    """Canal, drum, ossicles, semicircular canals, cochlea and pharyngeal tube."""
    spiral = [at(215 + t * 12, 27 - t * .36, 64, 36) for t in range(66)]
    return (P('M-100,-14C-78,-10 -58,-18 -38,-16M-100,16C-78,18 -54,12 -32,20') + P('M-40,-22Q-26,0 -31,26')
            + P('M-31,8L-26,-18') + P('M-29,-18C-38,-26 -32,-38 -24,-37C-15,-36 -15,-24 -21,-18M-17,-33C-10,-38 -2,-34 0,-29L11,-25L0,-20C-2,-14 -2,-6 -1,2M-7,2C-9,-6 -8,-14 -10,-19L-16,-22M-4,4L13,-6V12Z') + E(28, 2, 11, 16)
            + P('M18,-7C0,-74 54,-80 37,-11M24,-14C14,-60 42,-62 32,-14') + P('M39,-4C66,-66 108,-26 40,6M44,-6C64,-44 84,-24 44,-3')
            + P(line(spiral)) + P('M92,28L106,22M92,42L106,38') + P('M-28,30C-8,32 4,46 12,60L38,92M-12,18C6,22 16,36 24,48L54,86'))


def nose():
    """Side view of the face with sinuses and turbinates."""
    return (P('M-14,-92C-36,-84 -42,-64 -40,-44C-40,-34 -50,-16 -66,4C-74,14 -66,22 -54,22C-50,30 -52,34 -56,40C-60,46 -56,52 -50,54C-54,60 -52,64 -48,66C-52,80 -42,92 -24,92C-8,92 4,86 14,78')
            + P('M-28,-74C-18,-78 -14,-62 -18,-48C-22,-40 -32,-46 -32,-56C-32,-64 -32,-72 -28,-74Z') + C(34, -28, 13)
            + P('M-28,-22C-8,-34 8,-32 14,-22M-34,-6C-12,-18 14,-16 20,-6C10,2 -2,-6 -12,-2M-42,10C-20,-2 16,0 24,10C14,18 -2,10 -14,14') + P('M-48,28H26C36,30 40,40 34,48C28,42 24,38 14,38H-46')
            + P('M52,-20C56,10 54,40 50,92') + P('M-46,56C-20,46 10,46 20,66C22,76 24,84 24,92'))


def larynx():
    return (P('M-40,-66C-48,-84 -34,-86 -30,-72C-12,-62 12,-62 30,-72C34,-86 48,-84 40,-66C22,-48 -22,-48 -40,-66Z') + P('M-32,-38C-30,-50 -36,-50 -38,-40M32,-38C30,-50 36,-50 38,-40') + P('M0,-28L-12,-40H-34C-40,-16 -36,8 -26,22L0,30L26,22C36,8 40,-16 34,-40H12Z') + P('M0,-28V12')
            + P('M-24,32Q0,42 24,32V44Q0,54 -24,44Z') + ''.join(P(f'M-22,{y}Q0,{y + 9} 22,{y}V{y + 8}Q0,{y + 17} -22,{y + 8}Z') for y in (52, 66, 80)))


def fork():
    return (P('M-22,-88V-14C-22,8 -5,10 -5,18V74C-5,82 5,82 5,74V18C5,10 22,8 22,-14V-88H12V-16C12,-4 -12,-4 -12,-16V-88Z') + P('M-34,-76Q-42,-56 -34,-36M-46,-84Q-60,-56 -46,-28M34,-76Q42,-56 34,-36M46,-84Q60,-56 46,-28') + text(0, 100, '512', 14))


def otoscope():
    return (P('M-8,-54L-78,-34C-84,-32 -84,-22 -78,-22L-8,-16') + P('M-8,-60H26C36,-60 40,-52 40,-42V-26C40,-16 34,-10 26,-10H-8Z') + C(20, -35, 11) + P('M40,-44H48V-26H40') + P('M4,-10V0H28V-10M2,0H30L34,80C34,90 -2,90 -2,80ZM2,14H31M10,28V70M16,28V70M22,28V70'))


def throat():
    """Open mouth with uvula, tonsils and tongue."""
    return (P('M-84,-4C-66,-46 -30,-64 -14,-54Q0,-46 14,-54C30,-64 66,-46 84,-4C66,54 34,70 0,70C-34,70 -66,54 -84,-4Z') + P('M-66,-4C-50,-34 -24,-42 0,-40C24,-42 50,-34 66,-4C52,40 28,54 0,54C-28,54 -52,40 -66,-4Z')
            + P('M-46,-25V-15H-30M-30,-34V-15H-14M-14,-39V-15H14M14,-39V-15H30M30,-34V-15H46V-25M0,-39V-15') + P('M-34,12C-32,-4 -14,-6 -6,-2V8C-6,16 6,16 6,8V-2C14,-6 32,-4 34,12') + E(-29, 20, 6, 9, 14) + E(29, 20, 6, 9, -14) + P('M-40,40C-30,22 -12,24 0,30C12,24 30,22 40,40M0,30V46'))


def headmirror():
    return C(0, 22, 46) + C(0, 22, 38) + C(0, 22, 8) + P('M-22,8C-18,0 -12,-6 -4,-8') + P('M-6,-24V-38H6V-24') + P('M-88,-34C-50,-62 50,-62 88,-34M-88,-50C-50,-78 50,-78 88,-50M-88,-34V-50M88,-34V-50')


def sound(w, y):
    """Sound wave, loud and soft by turns."""
    pts = [(x, y - 34 * (.18 + .82 * math.sin(math.pi * x / 200) ** 2) * math.sin(2 * math.pi * x / 25)) for x in range(0, w + 1, 2)]
    return P(line(pts))


ART = {
    'ophthal': {
        'band': svg(1600, 240, lens_rays(1600, 186) + put(eyeball(), 1240, 82, .9) + put(eye(), 1455, 84, .9) + put(snellen(), 1050, 90, .8, 5) + put(glasses(), 850, 74, .9, -8) + put(fundus(), 640, 80, .84) + put(ophthalmoscope(), 465, 84, .82, 14) + put(eye(), 270, 88, .8, -5) + put(dropper(), 85, 82, .82, -10)),
        'hero': svg(620, 260, put(eyeball(), 115, 132, 1.12) + put(snellen(), 325, 134, 1.12) + put(eye(), 510, 132, 1.05)),
        'tile': tile(((eyeball(), .8), (glasses(), .8), (fundus(), .8), (snellen(), .75), (eye(), .8), (ophthalmoscope(), .8), (dropper(), .8), (eyeball(), .7)))},
    'fmt': {
        'band': svg(1600, 240, evidence(1600, 188) + put(shot_skull(), 1240, 78, .8) + put(scales(), 1450, 78, .84) + put(fingerprint(), 1060, 80, 1.02, 6) + put(dagger(), 860, 66, .9, -14) + put(microscope(), 665, 78, .82) + put(poison(), 500, 78, .78, 8) + put(cuffs(), 300, 76, .85, -8) + put(magnifier(), 100, 84, .8)),
        'hero': svg(620, 260, put(magnifier(), 110, 132, 1.1) + put(shot_skull(), 315, 130, 1.12) + put(scales(), 510, 132, 1.05)),
        'tile': tile(((shot_skull(), .75), (dagger(), .8), (fingerprint(), .95), (scales(), .8), (poison(), .8), (cuffs(), .8), (microscope(), .8), (cartridge(), .9)))},
    'psm': {
        'band': svg(1600, 240, village(1600, 230) + put(family(), 1240, 82, .84) + put(virus(), 1455, 80, .95) + put(mosquito(), 1045, 78, .95) + put(vial(), 890, 82, .88, 10) + put(syringe(), 725, 78, .9, -18) + put(epicurve(), 525, 86, .85) + put(tap(), 310, 78, .85) + put(clinic(), 105, 82, .85)),
        'hero': svg(620, 260, put(family(), 110, 132, 1.12) + put(clinic(), 320, 134, 1) + put(syringe(), 510, 86, .88, -18) + put(virus(), 520, 184, .72)),
        'tile': tile(((family(), .75), (syringe(), .8), (virus(), .8), (mosquito(), .85), (clinic(), .75), (tap(), .8), (epicurve(), .75), (vial(), .85)))},
    'ent': {
        'band': svg(1600, 240, sound(1600, 186) + put(inner_ear(), 1240, 78, .9) + put(nose(), 1465, 80, .82) + put(ear(), 1055, 80, .85) + put(throat(), 860, 76, .85) + put(larynx(), 685, 80, .8) + put(otoscope(), 520, 82, .82, 6) + put(fork(), 365, 78, .78, 14) + put(headmirror(), 215, 86, .8, -6) + put(ear(), 65, 82, .8, -8)),
        'hero': svg(620, 260, put(ear(), 85, 132, 1.2) + put(inner_ear(), 295, 132, 1.15) + put(nose(), 525, 132, 1.15)),
        'tile': tile(((ear(), .8), (throat(), .8), (nose(), .8), (inner_ear(), .85), (fork(), .8), (larynx(), .8), (otoscope(), .8), (headmirror(), .75)))},
}


def main():
    css = '/* art: made by tools/make_art_3rd_year.py */\n' + ''.join(
        f"{'body' if k == 'ophthal' else f'body[data-s={k}]'}{{" + ''.join(f'--{p}-art:{u};' for p, u in v.items()) + '}\n' for k, v in ART.items()) + '/* art end */\n'
    html = PAGE.read_text(encoding='utf-8')
    html, k = re.subn(r'/\* art: .*?/\* art end \*/\n', lambda _: css, html, flags=re.S)
    if k != 1:
        raise SystemExit('art block not found')
    PAGE.write_text(html, encoding='utf-8')
    print(f'backgrounds: {len(css) // 1024} KB')


if __name__ == '__main__':
    main()
