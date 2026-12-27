"""Makes the pictures the site uses. Run again after a change in map/ or draw/:
   python3 -I app/pictures/build.py FIGS.jsonl OPENSTAX_DIR
Writes webp/*.webp (OpenStax figures) and pictures.json (which picture belongs to what, with credits).
Own drawings stay as code in draw/ and are added as SVG by the site build."""
import json, sys, subprocess, tempfile, io
from pathlib import Path
from concurrent.futures import ProcessPoolExecutor
HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from PIL import Image
import resolve as R
Image.MAX_IMAGE_PIXELS = 200_000_000   # the books hold very large, trusted-size scans
OUT = HERE / 'webp'

def convert(job):
    key, src = job
    im = Image.open(src).convert('RGBA'); bg = Image.new('RGBA', im.size, 'white'); bg.alpha_composite(im); im = bg.convert('RGB')
    w, h = im.size; lab = max(w, h); scale = min(1, 1300 / lab, max(900 / lab, (640_000 / (w * h)) ** .5))
    if scale < 1: im = im.resize((round(w * scale), round(h * scale)), Image.LANCZOS)
    for q in (74, 66, 58, 50, 42, 34):
        b = io.BytesIO(); im.save(b, 'WEBP', quality=q, method=6)
        if b.tell() <= 50_000: break
    (OUT / f'{key}.webp').write_bytes(b.getvalue())
    return key, im.size, b.tell()

if __name__ == '__main__':
    figs, books = sys.argv[1], Path(sys.argv[2])
    with tempfile.TemporaryDirectory() as d:
        subprocess.run(['node', HERE / 'drawings.mjs', f'{d}/dr.json'], check=True)
        out, problems = R.resolve(figs, f'{d}/dr.json')
    if problems: sys.exit('\n'.join(problems))
    OUT.mkdir(exist_ok=True)
    for f in OUT.glob('*.webp'):
        if f.stem not in out['files']: f.unlink()
    files = {}
    with ProcessPoolExecutor() as ex:
        for key, (w, h), n in ex.map(convert, [(k, books / f['repo'] / f['file']) for k, f in out['files'].items()]):
            f = out['files'][key]; credit = f['cap'][f['cap'].rfind('(credit'):].strip() if '(credit' in f['cap'] else ''
            files[key] = {'w': w, 'h': h, 'bytes': n, 'title': f['title'] or f['module'], 'alt': f['alt'], 'caption': f['cap'].split('(credit')[0].strip(), 'credit': credit.strip('()'),
                          'book': f['book'], 'bookUrl': f"https://openstax.org/details/books/{f['slug']}", 'file': f"https://github.com/openstax/{f['repo']}/blob/main/{f['file']}", 'licence': f['lic']}
    (HERE / 'pictures.json').write_text(json.dumps({'chapters': out['chapters'], 'topics': out['topics'], 'files': files}, ensure_ascii=False, indent=1))
    big = sorted(files.items(), key=lambda x: -x[1]['bytes'])[:3]
    print(len(files), 'figures', round(sum(f['bytes'] for f in files.values()) / 1e6, 1), 'MB; largest', [(k, v['bytes']) for k, v in big])
