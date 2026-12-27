// Reads the question data inside the existing PYQ pages and writes app/data.json + DATA_REPORT.md.
//   node app/extract.mjs
// The pages are only read, never changed. Question text is copied character for character.
import { readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { createHash } from 'node:crypto';
import vm from 'node:vm';

const ROOT = fileURLToPath(new URL('..', import.meta.url));
const SOURCES = [
  { year: 1, name: '1st Year', file: '1st-year/index.html', subjects: { anat: 'Anatomy', physio: 'Physiology', biochem: 'Biochemistry' } },
  { year: 2, name: '2nd Year', file: 'index.html', subjects: { patho: 'Pathology', micro: 'Microbiology', pharma: 'Pharmacology' } },
  { year: 3, name: '3rd Year', file: '3rd-year/index.html', subjects: { ophthal: 'Ophthalmology', ent: 'ENT', fmt: 'Forensic Medicine', psm: 'PSM' } },
];
// Other pages in the repository that carry a copy of the same questions; checked, not imported twice.
const COPIES = ['3rd-year-scroll/index.html'];

const norm = t => t.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const read = f => readFileSync(ROOT + f, 'utf8');
const blocks = html => Object.fromEntries([...html.matchAll(/<script type="application\/json" id="data-([^"]+)">([\s\S]*?)<\/script>/g)].map(m => [m[1], JSON.parse(m[2])]));
const md5 = s => createHash('md5').update(s).digest('hex').slice(0, 10);

function notesOf(html) {
  const m = html.match(/const NOTES=(\{[\s\S]*?\n?\});\nconst LS/);
  return m ? vm.runInNewContext('(' + m[1] + ')', {}, { timeout: 1000 }) : {};
}

const inst = p => p.inst === 'Univ' ? 'University' : /gmers/i.test(p.l + ' ' + p.full) ? 'GMERS Godhra' : /zydus/i.test(p.l + ' ' + p.full) ? 'Zydus Dahod' : 'College';

function subject(key, name, d, notes) {
  const chapters = d.chapters.map((c, i) => ({ id: `${key}-${i + 1}`, no: String(c.no), name: c.n, part: d.parts[c.part] ?? '', topics: [] }));
  const topicAt = new Map();
  for (const q of d.q) {
    const refs = q.r ? q.r.map(r => key === 'pharma'
      ? { paper: r[0], place: r[1], style: r[2], wording: r[3] }
      : { paper: r[0], place: r[1] || '', marks: r[2] || '', ...(r[3] > 1 ? { times: r[3] } : {}) })
      : q.p.map(p => ({ paper: p }));
    const named = refs.reduce((a, r) => a + (r.times || 1), 0);
    const out = {
      id: `${key}:${q.id}`, text: q.t, type: q.ty,
      style: q.tl ?? '', marks: q.ms ?? [q.m], marksText: q.mt ?? String(q.m), marksNote: q.mn ?? '', note: q.n ?? '',
      times: q.fr ?? named, ...(q.fr && q.fr !== named ? { unnamed: q.fr - named } : {}), asked: refs,
    };
    const k = q.c + '|' + norm(q.t);
    if (!topicAt.has(k)) {
      const t = { id: `${key}-t-${q.id}`, title: q.t, questions: [] };
      topicAt.set(k, t);
      chapters[q.c].topics.push(t);
    }
    topicAt.get(k).questions.push(out);
  }
  return {
    id: key, name, parts: d.parts, notes: notes[key] ?? [],
    paperCount: d.total ?? d.papers.length,
    papers: d.papers.map(p => ({ id: p.id, label: p.l, inst: inst(p), university: p.inst === 'Univ', year: p.y || null, month: p.mo || null, name: p.full || '', date: p.date || '', exam: p.ex || '', part: p.pp || '', note: p.st || '', ...(p.np !== undefined && p.np !== 1 ? { covers: p.np } : {}) })),
    chapters,
  };
}

const data = { title: 'MBBS PYQ by @Siyaram1998', maker: '@siyaram1998', years: [] };
const src = {};
for (const s of SOURCES) {
  const html = read(s.file), b = blocks(html), notes = notesOf(html);
  data.years.push({
    id: s.year, name: s.name,
    subjects: Object.entries(s.subjects).map(([k, name]) => {
      if (!b[k]) return { id: k, name, missing: true, chapters: [], papers: [], parts: [], notes: [] };
      src[k] = { ...b[k], file: s.file, name };
      return subject(k, name, b[k], notes);
    }),
  });
}
writeFileSync(ROOT + 'app/data.json', JSON.stringify(data));

/* ---------- check: the numbers the original pages show on screen, against data.json ---------- */
const { chromium } = createRequire(import.meta.url)('playwright');
const browser = await chromium.launch();
const shown = {};
await Promise.all(SOURCES.map(async s => {
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); // the chapter menu is only visible on phones
  page.setDefaultTimeout(8000);
  await page.route(/^https?:/, r => r.abort());
  await page.goto('file://' + ROOT + s.file);
  for (const k of Object.keys(s.subjects)) {
    if (!src[k]) continue;
    await page.click(`.sb[data-sub="${k}"]`);
    await page.click('.vt[data-view="overview"]');
    await page.waitForFunction(k => document.body.dataset.s === k && document.querySelector('.figs'), k);
    const fig = await page.$$eval('.figs .fig', els => Object.fromEntries(els.map(e => [e.querySelector('span').textContent, e.querySelector('b').textContent])));
    // open every chapter and count the question cards really drawn on the page
    await page.click('.vt[data-view="chapters"]');
    const n = src[k].chapters.length, cards = [];
    for (let i = 0; i < n; i++) {
      await page.selectOption('#chsel', String(i));
      cards.push(await page.$$eval('article.qc .qt', els => els.map(e => e.textContent)));
    }
    shown[k] = { fig, cards };
  }
  await page.close();
}));
await browser.close();

const rows = [], problems = [], perChapter = [];
let totalSrc = 0, totalOut = 0;
for (const y of data.years) for (const s of y.subjects) {
  if (s.missing) { rows.push(`| ${y.name} | ${s.name} | - | no file | - | - | - | Coming soon |`); continue; }
  const S = src[s.id], sh = shown[s.id];
  const qs = s.chapters.flatMap(c => c.topics.flatMap(t => t.questions));
  const times = qs.reduce((a, q) => a + q.times, 0);
  const srcTimes = S.q.reduce((a, q) => a + (q.fr ?? (q.r && s.id !== 'pharma' ? q.r.reduce((x, r) => x + (r[3] || 1), 0) : q.p.length)), 0);
  const drawn = sh.cards.reduce((a, c) => a + c.length, 0);
  const figN = +sh.fig['Distinct questions'].replace(/\D/g, ''), figT = +(sh.fig['Times asked'] ?? sh.fig['Total appearances'] ?? '').replace(/\D/g, '');
  const ok = (cond, msg) => { if (!cond) problems.push(`${s.name}: ${msg}`); return cond; };
  let good = ok(S.q.length === qs.length, `source ${S.q.length}, data.json ${qs.length}`);
  good &= ok(drawn === qs.length, `original page draws ${drawn} cards, data.json has ${qs.length}`);
  good &= ok(figN === qs.length, `original page says ${figN} questions`);
  good &= ok(srcTimes === times, `times asked ${srcTimes} vs ${times}`);
  if (figT) good &= ok(figT === times, `original page says ${figT} times asked, data.json ${times}`);
  good &= ok(new Set(qs.map(q => q.id)).size === qs.length, 'duplicate ids');
  s.chapters.forEach((c, i) => {
    const a = c.topics.flatMap(t => t.questions.map(q => q.text)).sort(), b = [...sh.cards[i]].sort();
    const same = a.length === b.length && a.every((t, j) => t === b[j]);
    good &= ok(same, `chapter ${c.no} ${c.name}: wording or count differs from the page (${a.length} vs ${b.length})`);
    perChapter.push(`| ${s.name} | ${c.no}. ${c.name} | ${b.length} | ${a.length} | ${same ? 'exact' : 'DIFFERENT'} |`);
  });
  for (const q of qs) for (const r of q.asked) ok(s.papers.some(p => p.id === r.paper), `question ${q.id} names unknown paper ${r.paper}`);
  totalSrc += S.q.length; totalOut += qs.length;
  const topics = s.chapters.reduce((a, c) => a + c.topics.length, 0);
  rows.push(`| ${y.name} | ${s.name} | ${S.file} | ${S.q.length} | ${drawn} | ${qs.length} | ${times} | ${topics} | ${good ? 'match' : 'MISMATCH'} |`);
}
const copyRows = COPIES.filter(f => existsSync(ROOT + f)).flatMap(f => Object.entries(blocks(read(f))).map(([k, d]) => {
  const same = src[k] && md5(JSON.stringify(d.q)) === md5(JSON.stringify(src[k].q));
  if (!same) problems.push(`${f}: ${k} differs from the main page`);
  return `| ${f} | ${src[k]?.name ?? k} | ${d.q.length} | ${same ? 'identical copy' : 'DIFFERENT'} |`;
}));
// mercury.html keeps the 1st-year questions in its own layout, so only the wording is compared
if (existsSync(ROOT + 'mercury.html')) {
  const h = read('mercury.html').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;|&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  for (const k of ['anat', 'physio', 'biochem']) {
    const missing = src[k].q.filter(q => !h.includes(JSON.stringify(q.t).slice(1, -1)) && !h.includes(q.t)).length;
    copyRows.push(`| mercury.html | ${src[k].name} | ${src[k].q.length - missing} of ${src[k].q.length} found by exact wording | ${missing ? `${missing} written differently there` : 'same questions'} |`);
  }
}
const count = f => data.years.flatMap(y => y.subjects).map(s => [s, s.chapters.flatMap(c => c.topics.flatMap(t => t.questions)).filter(f).length]).filter(x => x[1]);
const list = f => count(f).map(([s, n]) => `${s.name} ${n}`).join(', ') || 'none';
writeFileSync(ROOT + 'DATA_REPORT.md', `# Data report

Made by \`node app/extract.mjs\`. It copies the questions out of the existing pages into \`app/data.json\`, then opens
the original pages in a real browser, opens every chapter, counts the question cards drawn there and compares every wording.

**${totalOut} questions in data.json, ${totalSrc} in the source files. ${problems.length ? problems.length + ' problems, see below.' : 'No mismatch.'}**

| Year | Subject | Source file | In file | Drawn on the original page | In data.json | Times asked | Topics | Result |
|---|---|---|---|---|---|---|---|---|
${rows.join('\n')}

${problems.length ? '## Problems\n\n' + problems.map(p => '- ' + p).join('\n') + '\n' : ''}
## Other pages that hold a copy

| File | Subject | Questions | Result |
|---|---|---|---|
${copyRows.join('\n')}

\`scroll.html\` has no questions of its own; it reads \`index.html\`.

## What the source files do not give (left empty, never filled in)

- MCQs and answers: none of the files has any. The notes in each file say MCQs were left out.
- No marks: ${list(q => !q.marks.length || !q.marks[0])}.
- Papers whose year is not given: ${data.years.flatMap(y => y.subjects).map(s => [s.name, s.papers.filter(p => !p.year).length]).filter(x => x[1]).map(x => x.join(' ')).join(', ')}.
- Some of the times asked are in papers the file does not name: ${list(q => q.unnamed)}. The site shows the printed total and says how many are not named.
- Chapters with no question in any paper: ${data.years.flatMap(y => y.subjects).flatMap(s => s.chapters.filter(c => !c.topics.length).map(c => `${s.name} ${c.no}. ${c.name}`)).join('; ')}.
- Exact wording of each paper: only Pharmacology has it. The other files have one wording per question.

## How the levels map

Year > subject > chapter come from the files. The files have one row per question; rows of one chapter with the same wording
asked at different marks (the original pages link these as "same question also asked as") sit under one topic, and every row stays separate inside it.

## Every chapter

| Subject | Chapter | Cards on the original page | In data.json | Wording |
|---|---|---|---|---|
${perChapter.join('\n')}
`);
console.log(rows.join('\n')); console.log(copyRows.join('\n'));
console.log(problems.length ? 'PROBLEMS\n' + problems.join('\n') : `OK ${totalOut}/${totalSrc}`);
process.exitCode = problems.length ? 1 : 0;
