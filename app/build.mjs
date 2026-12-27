// Makes both builds from the same code:  node app/build.mjs
//   dist/offline/PYQ-3D.html   one file with everything inside
//   dist/online/               the same site as files, installable, works offline after the first visit
//   dist/1st-year/ … and dist/offline/1st-Year-MBBS-PYQ-by-Siyaram1998.html …   the same two for one year alone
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
const data = JSON.parse(text('data.json'));

const js = (await build({ entryPoints: [here('src/main.js').pathname], bundle: true, minify: true, format: 'iife', target: 'es2021', write: false, legalComments: 'none' })).outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
const FONTS = [['Archivo', 'archivo', '100 900', 'font-stretch:62% 125%;'], ['Source Serif 4', 'source-serif-4', '200 900', '']];
const css = src => text('src/style.css').replace('/*FONTS*/', FONTS.map(([n, f, w, x]) => `@font-face{font-family:"${n}";src:url(${src(f)}) format("woff2");font-weight:${w};${x}font-display:swap}`).join('')).replace(/\/\*[^*]*\*\//g, '').replace(/\n/g, '');
const out = here('../dist/'); rmSync(out, { recursive: true, force: true }); mkdirSync(new URL('offline/', out), { recursive: true });
const pick = (o, keys) => Object.fromEntries(Object.entries(o).filter(([k]) => keys.has(k)));
function only(y) {      // one year alone, with only the pictures it shows
  const cs = y.subjects.flatMap(s => s.chapters), chapters = pick(pics.chapters, new Set(cs.map(c => c.id))), topics = pick(pics.topics, new Set(cs.flatMap(c => c.topics.map(t => t.id)))), keys = new Set([...Object.values(chapters), ...Object.values(topics)]);
  return { d: { ...data, years: [y] }, p: { ...pics, chapters, topics, files: pick(pics.files, keys), drawings: pick(pics.drawings, new Set([...keys].filter(k => k.startsWith('d:')).map(k => k.slice(2)))) } };
}
const sheet = css(f => `fonts/${f}.woff2`), v = hash(js + sheet), log = [];
// `cache` starts the names of a site's saved copies. All sites share one origin, so no name may begin like another.
function make({ dir, file, cache, short, y, d = data, p = pics }) {
  const name = `${y ? y.name + ' ' : ''}MBBS PYQ by @Siyaram1998`, what = y ? y.subjects.map(s => s.name).join(', ') : 'ten MBBS subjects', files = Object.keys(p.files), draws = Object.keys(p.drawings), url = `siyaramgadri1998-png.github.io/mbbs-pyq/dist/${dir}/`;
  const page = o => { const t = text('src/index.html').replace('<title>', `<title>${y ? y.name + ' ' : ''}`).replace('<b>MBBS PYQ', `<b>${y ? y.name + '<br>' : ''}MBBS PYQ`).replace('ten MBBS subjects', what); return t.replace('<!--HEAD-->', () => o.head).replace('<!--STUCK-->', () => o.stuck).replace('<!--DATA-->', () => json(d)).replace('<!--PICS-->', () => json(p)).replace('<!--APP-->', () => o.app).replace('<!--IMAGES-->', () => o.images); };

  const single = page({
    head: `<link rel="icon" href="data:image/png;base64,${b64('icons/icon-192.png')}"><style>${css(f => `data:font/woff2;base64,${b64(`../fonts/${f}.woff2`)}`)}</style>`, app: `<script>${js}</script>`,
    stuck: `<p class="stuck">Stuck here? The iPhone file preview cannot run this page. Open it in Safari:<br><a href="https://${url}">${url}</a></p>`,
    images: [...files.map(k => `<script type="text/plain" id="p-${k}">${b64(`pictures/webp/${k}.webp`)}</script>`), ...draws.map(k => `<script type="text/plain" id="p-d-${k}">${svg[k]}</script>`)].join('\n'),
  });
  const mb = Buffer.byteLength(single) / 1e6; if (mb >= 25) throw Error(`${file} is ${mb} MB, the limit is 25 MB`); writeFileSync(new URL(`offline/${file}.html`, out), single);

  const on = new URL(dir + '/', out), put = (n, s) => writeFileSync(new URL(n, on), s); mkdirSync(new URL('pics/', on), { recursive: true });
  const index = page({ head: `<link rel="manifest" href="manifest.webmanifest"><link rel="icon" href="icons/icon-192.png"><link rel="apple-touch-icon" href="icons/apple-touch-icon.png"><link rel="stylesheet" href="style.css?v=${v}">`, app: `<script src="app.js?v=${v}"></script>`, stuck: '', images: '' }).replace('<html ', '<html data-online ');
  put('index.html', index); put('app.js', js); put('style.css', sheet);
  mkdirSync(new URL('fonts/', on)); for (const [, f] of FONTS) cpSync(here(`../fonts/${f}.woff2`), new URL(`fonts/${f}.woff2`, on)); cpSync(here('../fonts/LICENSE.txt'), new URL('fonts/LICENSE.txt', on));
  cpSync(here('icons/'), new URL('icons/', on), { recursive: true });
  for (const k of files) cpSync(here(`pictures/webp/${k}.webp`), new URL(`pics/${k}.webp`, on)); for (const k of draws) put(`pics/${k}.svg`, svg[k]);
  put('manifest.webmanifest', JSON.stringify({ name, short_name: short, description: `Previous-year questions of ${what} in 3D. Made by @siyaram1998.`, start_url: './', scope: './', display: 'standalone', background_color: '#1B0F24', theme_color: '#1B0F24', icons: [{ src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' }, { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' }, { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }] }, null, 1));
  const core = ['./', `app.js?v=${v}`, `style.css?v=${v}`, 'manifest.webmanifest', ...FONTS.map(f => `fonts/${f[1]}.woff2`), 'icons/icon-192.png', 'icons/icon-512.png', 'icons/apple-touch-icon.png'];
  const images = [...files.map(k => `pics/${k}.webp`), ...draws.map(k => `pics/${k}.svg`)];
  const iv = createHash('sha256'); for (const f of images) iv.update(readFileSync(new URL(f, on)));
  put('sw.js', text('src/sw.js').replaceAll('/*SITE*/', cache).replace('/*CORE*/', hash(index + js + sheet)).replace('/*PICS*/', iv.digest('hex').slice(0, 12)).replace('/*FILES*/[]', JSON.stringify(core)).replace('/*IMAGES*/[]', JSON.stringify(images)));
  log.push(`${dir}: ${images.length} pictures, single file ${mb.toFixed(1)} MB`);
}
make({ dir: 'online', file: 'PYQ-3D', cache: 'pyq3d-', short: 'PYQ by Siyaram' });
for (const y of data.years) { const dir = y.name.toLowerCase().replace(' ', '-'); make({ dir, file: y.name.replace(' ', '-') + '-MBBS-PYQ-by-Siyaram1998', cache: `pyq-${dir}-`, short: y.name + ' PYQ', y, ...only(y) }); }
console.log(`${log.join('; ')}; app ${(js.length / 1e3).toFixed(0)} KB`);
