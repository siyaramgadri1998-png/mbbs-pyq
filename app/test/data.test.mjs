// Checks the counting in src/data.js against data.json read in a second, simpler way.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { build, search, top, inYear, countTypes, history, paperParts } from '../src/data.js';
import { modelFor, MODELS } from '../src/models-map.js';
const read = p => JSON.parse(readFileSync(new URL(p, import.meta.url)));
const raw = read('../data.json'), pics = read('../pictures/pictures.json'), db = build(read('../data.json'), pics);
const rows = raw.years.flatMap((y, i) => y.subjects.flatMap(s => s.chapters.flatMap(c => c.topics.flatMap(t => t.questions.map(q => ({ ...q, y: i + 1, s: s.id, c: c.id, t: t.id }))))));
assert.equal(db.questions.length, 2994); assert.equal(rows.length, 2994);
assert.equal(db.question.size, 2994, 'question ids are unique');
for (const s of db.subjects) {
  const mine = rows.filter(r => r.s === s.id), times = mine.reduce((n, r) => n + r.times, 0);
  assert.equal(s.questions.length, mine.length); assert.equal(s.times, times);
  // every time asked is in one exam year or is shown as "year not given"
  assert.equal(s.chapters.reduce((n, c) => n + [...s.examYears, 'none'].reduce((m, y) => m + inYear(c, y), 0), 0), times, s.id + ' years add up');
  assert.equal(countTypes(s.questions).reduce((n, t) => n + t.n, 0), mine.length, s.id + ' types add up');
  assert.ok(s.ranked.every((c, i, a) => !i || a[i - 1].times >= c.times));
}
for (const c of db.chapters) assert.ok(c.pic, c.id + ' has a picture');
for (const c of db.chapters) for (const t of c.topics) if (t.times >= 3) assert.ok(t.pic, t.id + ' has its own picture');
for (const c of db.chapters) assert.ok(MODELS.includes(modelFor(c)), c.id + ' has a 3D object');
assert.equal(search(db, {}).length, 2994);
assert.equal(search(db, { subject: 'psm', marks: '7' }).length, rows.filter(r => r.s === 'psm' && r.marks.includes(7)).length);
assert.equal(search(db, { year: '2', min: '5' }).length, rows.filter(r => r.y === 2 && r.times >= 5).length);
assert.equal(search(db, { marks: 'none' }).length, rows.filter(r => !r.marks.length).length);
assert.ok(search(db, { q: 'BRACHIAL plexus' }).length > 0 && search(db, { q: 'brachial plexus' })[0].findText.includes('brachial'));
assert.equal(search(db, { q: 'zzzz' }).length, 0);
assert.equal(top(db, '', '', 1)[0].times, Math.max(...rows.map(r => r.times)));
for (const q of db.questions) {      // the years and papers under each question add up to its number, and no paper is lost
  const h = history(q); assert.equal(h.reduce((n, g) => n + g.n, 0), q.times, q.id); assert.equal(h.reduce((n, g) => n + g.papers.length, 0), q.asked.length, q.id);
  for (const g of h) assert.equal(g.n, g.year ? q.byYear[g.year] : q.unknownYear, `${q.id} ${g.year}`); assert.ok(h.every((g, i) => !i || h[i - 1].year > g.year));
}
const part = (s, id) => { const { exam, when } = paperParts(db.subject.get(s).papers.find(p => p.label === id)); return `${when} | ${exam}`; };
assert.equal(part('patho', 'Zydus IA-1 Jan-2026'), 'Jan | 1st Internal'); assert.equal(part('psm', 'Zydus Internal 10 May 2022'), '10 May | Internal'); assert.equal(part('fmt', 'Zydus Term-2 Aug 2020'), 'Aug | 2nd Term'); assert.equal(part('anat', 'University Dec 2022 P-I'), 'Dec | Paper I');
for (const s of db.subjects) for (const p of s.papers) assert.ok(!/IA-|\bP-I|\b20\d\d$|^\W|  /.test(paperParts(p).exam), `${s.id} ${p.label}: ${paperParts(p).exam}`);
assert.ok(top(db, 'anat', 2024, 20).every(q => q.byYear[2024]));
console.log('data: all checks passed,', db.questions.length, 'questions,', db.chapters.length, 'chapters');
