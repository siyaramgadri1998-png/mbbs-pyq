#!/usr/bin/env python3
"""Pack 1st-year/ (or 3rd-year/, or the 2nd year page at the root) into one HTML file that works without internet.

  python3 tools/make_offline_1st_year.py 1st-Year-MBBS-PYQ.html
  python3 tools/make_offline_1st_year.py 3rd-Year-MBBS-PYQ.html 3rd-year
  python3 tools/make_offline_1st_year.py 2nd-Year-MBBS-PYQ.html .
"""
import base64, re, sys
from pathlib import Path

SITE = Path(__file__).resolve().parent.parent / (sys.argv[2] if len(sys.argv) > 2 else '1st-year')


def uri(path, mime):
    return f'data:{mime};base64,' + base64.b64encode((SITE / path).read_bytes()).decode()


html = (SITE / 'index.html').read_text(encoding='utf-8')
html = re.sub(r'url\((fonts/[\w.-]+\.woff2)\)', lambda m: f"url({uri(m[1], 'font/woff2')})", html)
html = html.replace('<link rel="manifest" href="manifest.webmanifest">\n', '')
html = re.sub(r'<link rel="apple-touch-icon"[^>]*>\n', '', html)
html = html.replace('href="icons/icon-192.png"', f'href="{uri("icons/icon-192.png", "image/png")}"')
if '<script src="art.js"></script>' in html:
    html = html.replace('<script src="art.js"></script>', '<script>' + (SITE / 'art.js').read_text(encoding='utf-8') + '</script>')
html = re.sub(r'<a class="story" href="scroll.html">.*?</a>', '', html)
# a single file cannot be installed as an app
html = html.replace('<button class="inst" id="inst">', '<button class="inst" id="inst" hidden>')
html = html.replace("inst.hidden=false;", '')
html = html.replace("if('serviceWorker' in navigator&&location.protocol!=='file:') navigator.serviceWorker.register('sw.js').catch(()=>{});\n", '')
left = re.findall(r'(?:src|href)="(?!data:|#|\')[^"]*"|url\((?!"?data:|#)[^)]{0,80}|sw\.js', html)
if left:
    raise SystemExit(f'still points outside the file: {left}')
Path(sys.argv[1]).write_text(html, encoding='utf-8')
print(sys.argv[1], len(html) // 1024, 'KB')
