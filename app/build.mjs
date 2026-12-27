// Makes both builds from the same code:  node app/build.mjs
//   dist/offline/PYQ-3D.html   one file with everything inside
//   dist/offline/1st-Year-… 2nd-Year-… 3rd-Year-MBBS-PYQ-by-Siyaram1998.html   the same for one year alone
//   dist/online/               the same site as files, installable, works offline after the first visit
import { build } from 'esbuild';
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
const here = p => new URL(p, import.meta.url), text = p => readFileSync(here(p), 'utf8'), b64 = p => readFileSync(here(p)).toString('base64');
const hash = s => createHash('sha256').update(s).digest('hex').slice(0, 12), json = o => JSON.stringify(o).replace(/</g, '\\u003c');

const draw = {}; for (const f of readdirSync(here('pictures/draw/'))) Object.assign(draw, (await import(here('pictures/draw/' + f))).default);
const pics = JSON.parse(text('pictures/pictures.json')), used = new Set([...Object.values(pics.chapters), ...Object.values(pics.topics)]);
pics.drawings = {}; const svg = {};
for (const k of [...used].filter(k => k.startsWith('d:')).map(k => k.slice(2)).sort()) {
  const s = svg[k] = draw[k].replace(/\n\s*/g, ' '), h = +s.match(/viewBox="0 0 720 ([\d.]+)"/)[1], title = s.match(/<title>([^<]*)<\/title>/)?.[1]; if (!title || /<\/?script/i.test(s)) throw Error('drawing ' + k); pics.drawings[k] = [Math.round(h), title.replace(/&amp;/g, '&')];
}
for (const f of Object.values(pics.files)) { delete f.bytes; delete f.licence; }
const files = Object.keys(pics.files), data = JSON.parse(text('data.json'));

const js = (await build({ entryPoints: [here('src/main.js').pathname], bundle: true, minify: true, format: 'iife', target: 'es2021', write: false, legalComments: 'none' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const FONTS = [['Archivo', 'archivo', '100 900', 'font-stretch:62% 125%;'], ['Source Serif 4', 'source-serif-4', '200 900', '']];
const css = src => text('src/style.css').replace('/*FONTS*/', FONTS.map(([n, f, w, x]) => `@font-face{font-family:"${n}";src:url(${src(f)}) format("woff2");font-weight:${w};${x}font-display:swap}`).join('')).replace(/\/\*[^*]*\*\//g, '').replace(/\n/g, '');
const page = (o, d = data, p = pics) => text('src/index.html').replace('<!--HEAD-->', () => o.head).replace('<!--DATA-->', () => json(d)).replace('<!--PICS-->', () => json(p)).replace('<!--APP-->', () => o.app).replace('<!--IMAGES-->', () => o.images);
const out = here('../dist/'); rmSync(out, { recursive: true, force: true }); mkdirSync(new URL('offline/', out), { recursive: true }); mkdirSync(new URL('online/pics/', out), { recursive: true });

const SITE = 'siyaramgadri1998-png.github.io/mbbs-pyq/dist/online/';
const single = (d, p) => page({
  head: `<link rel="icon" href="data:image/png;base64,${b64('icons/icon-192.png')}"><style>${css(f => `data:font/woff2;base64,${b64(`../fonts/${f}.woff2`)}`)}</style>`, app: `<script>${js}</script>`,
  images: [...Object.keys(p.files).map(k => `<script type="text/plain" id="p-${k}">${b64(`pictures/webp/${k}.webp`)}</script>`), ...Object.keys(p.drawings).map(k => `<script type="text/plain" id="p-d-${k}">${svg[k]}</script>`)].join('\n'),
}, d, p).replace('<!--STUCK-->', `<p class="stuck">Stuck here? The iPhone file preview cannot run this page. Open it in Safari:<br><a href="https://${SITE}${d.years.length === 1 ? '#/y/' + d.years[0].id : ''}">${SITE}</a></p>`);
const mb = {}, putFile = (name, s) => { mb[name] = Buffer.byteLength(s) / 1e6; if (mb[name] >= 25) throw Error(`${name} is ${mb[name]} MB, the limit is 25 MB`); writeFileSync(new URL('offline/' + name, out), s); };
putFile('PYQ-3D.html', single(data, pics));
const pick = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => keys.has(k)));
for (const y of data.years) {      // one year alone, with only the pictures it shows
  const cs = y.subjects.flatMap(s => s.chapters), chapters = pick(pics.chapters, new Set(cs.map(c => c.id))), topics = pick(pics.topics, new Set(cs.flatMap(c => c.topics.map(t => t.id)))), keys = new Set([...Object.values(chapters), ...Object.values(topics)]);
  putFile(`${y.name.replace(' ', '-')}-MBBS-PYQ-by-Siyaram1998.html`, single({ ...data, years: [y] }, { ...pics, chapters, topics, files: pick(pics.files, keys), drawings: pick(pics.drawings, new Set([...keys].filter(k => k.startsWith('d:')).map(k => k.slice(2)))) })
    .replace('<title>', `<title>${y.name} `).replace('<b>MBBS PYQ', `<b>${y.name}<br>MBBS PYQ`).replace('ten MBBS subjects', y.subjects.map(s => s.name).join(', ')));
}

const on = new URL('online/', out), put = (n, s) => writeFileSync(new URL(n, on), s);
const sheet = css(f => `fonts/${f}.woff2`), v = hash(js + sheet);
const index = page({ head: `<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png"><link rel="stylesheet" href="style.css?v=${v}">`, app: `<script src="app.js?v=${v}"></script>`, images: '' }).replace('<html ', '<html data-online ').replace('<!--STUCK-->', '');
put('index.html', index); put('app.js', js); put('style.css', sheet);
mkdirSync(new URL('fonts/', on)); for (const [, f] of FONTS) cpSync(here(`../fonts/${f}.woff2`), new URL(`fonts/${f}.woff2`, on)); cpSync(here('../fonts/LICENSE.txt'), new URL('fonts/LICENSE.txt', on));
cpSync(here('icons/'), new URL('icons/', on), { recursive: true });
for (const k of files) cpSync(here(`pictures/webp/${k}.webp`), new URL(`pics/${k}.webp`, on)); for (const [k, s] of Object.entries(svg)) put(`pics/${k}.svg`, s);
put('manifest.webmanifest', JSON.stringify({ id: './', name: 'MBBS PYQ by @Siyaram1998', short_name: 'PYQ by Siyaram', description: 'Previous-year questions of ten MBBS subjects in 3D. Made by @siyaram1998.', start_url: './', scope: './', display: 'standalone', background_color: '#1B0F24', theme_color: '#1B0F24', icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 1));
const core = ['./', `app.js?v=${v}`, `style.css?v=${v}`, 'manifest.webmanifest', ...FONTS.map(f => `fonts/${f[1]}.woff2`), 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
const images = [...files.map(k => `pics/${k}.webp`), ...Object.keys(svg).map(k => `pics/${k}.svg`)];
const iv = createHash('sha256'); for (const f of images) iv.update(readFileSync(new URL(f, on)));
put('sw.js', text('src/sw.js').replace('/*CORE*/', hash(index + js + sheet)).replace('/*PICS*/', iv.digest('hex').slice(0, 12)).replace('/*FILES*/[]', JSON.stringify(core)).replace('/*IMAGES*/[]', JSON.stringify(images)));

console.log(`offline ${Object.entries(mb).map(([n, m]) => `${n} ${m.toFixed(1)} MB`).join(', ')}; online ${images.length} pictures, app ${(js.length / 1e3).toFixed(0)} KB; ${data.years.flatMap(y => y.subjects).length} subjects`);
