// Everything the site counts comes from here, and here it comes from data.json only.
export const TYPES = { LAQ: 'Long', SAQ: 'Short', VSAQ: 'Very short', Essay: 'Essay' };
export const LEVELS = ['Not asked', 'Low', 'Medium', 'High'];
const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

export function build(raw, pictures) {
  const db = { years: raw.years, solo: raw.years.length === 1 ? raw.years[0].id : 0, subjects: [], chapters: [], questions: [], subject: new Map(), chapter: new Map(), question: new Map(), maker: raw.maker };
  raw.years.forEach(y => {
    y.no = y.id;
    for (const s of y.subjects) {
      s.year = y; s.paper = new Map(s.papers.map(p => [p.id, p])); s.questions = [];
      s.examYears = [...new Set(s.papers.map(p => p.year).filter(Boolean))].sort();
      for (const c of s.chapters) {
        c.subject = s; c.questions = []; c.pic = pictures.chapters[c.id];
        for (const t of c.topics) {
          t.chapter = c; t.times = sum(t.questions, q => q.times); t.pic = pictures.topics[t.id] || '';
          for (const q of t.questions) {
            q.topic = t; q.chapter = c; q.subject = s; q.byYear = {}; q.unknownYear = q.unnamed || 0;
            for (const a of q.asked) { const p = s.paper.get(a.paper), n = a.times || 1; if (p.year) q.byYear[p.year] = (q.byYear[p.year] || 0) + n; else q.unknownYear += n; }
            q.find = norm([q.text, t.title, q.note, c.name, s.name, ...q.asked.map(a => a.wording || '')].join(' \n '));
            q.findText = norm(q.text + ' ' + t.title);
            c.questions.push(q); s.questions.push(q); db.questions.push(q); db.question.set(q.id, q);
          }
        }
        c.topics.sort((a, b) => b.times - a.times);
        c.times = sum(c.questions, q => q.times); db.chapters.push(c); db.chapter.set(c.id, c);
      }
      s.times = sum(s.chapters, c => c.times);
      // Importance: the chapters that together make half of all times asked are High, the next 30% Medium, the rest Low.
      s.ranked = [...s.chapters].sort((a, b) => b.times - a.times); let run = 0;
      s.ranked.forEach((c, i) => { c.rank = i + 1; c.level = !c.times ? 0 : run < s.times * .5 ? 3 : run < s.times * .8 ? 2 : 1; run += c.times; });
      s.maxTimes = s.ranked[0].times; db.subjects.push(s); db.subject.set(s.id, s);
    }
  });
  db.examYears = [...new Set(db.subjects.flatMap(s => s.examYears))].sort();
  db.marks = [...new Set(db.questions.flatMap(q => q.marks))].sort((a, b) => a - b);
  return db;
}

export const inYear = (c, y) => sum(c.questions, q => y === 'none' ? q.unknownYear : q.byYear[y] || 0);
export const byTimes = (a, b) => b.times - a.times;
export const countTypes = qs => Object.keys(TYPES).map(k => ({ type: k, name: TYPES[k], n: qs.filter(q => q.type === k).length }));
export const lastAsked = qs => Math.max(0, ...qs.flatMap(q => Object.keys(q.byYear).map(Number)));

// f: {q, year, subject, chapter, marks, min, exam, type}; an empty value means "any".
export function search(db, f) {
  const words = norm(f.q || '').split(/\s+/).filter(Boolean);
  const pool = f.chapter ? db.chapter.get(f.chapter).questions : f.subject ? db.subject.get(f.subject).questions : db.questions;
  const hits = pool.filter(q => (!f.year || q.subject.year.no === +f.year) && (!f.marks || (f.marks === 'none' ? !q.marks.length : q.marks.includes(+f.marks)))
    && (!f.min || q.times >= +f.min) && (!f.exam || q.byYear[f.exam]) && (!f.type || q.type === f.type) && words.every(w => q.find.includes(w)));
  const score = q => (words.length && words.every(w => q.findText.includes(w)) ? 1000 : 0) + q.times;
  return hits.sort((a, b) => score(b) - score(a));
}

// The questions asked most often; with an exam year, those asked most often in that year.
export function top(db, scope, exam, n) {
  const pool = !scope ? db.questions : db.subject.has(scope) ? db.subject.get(scope).questions : db.questions.filter(q => q.subject.year.no === +scope);
  const score = q => exam ? q.byYear[exam] || 0 : q.times;
  return pool.filter(score).sort((a, b) => score(b) - score(a) || b.times - a.times).slice(0, n);
}

// Where a question was asked. The file's short paper names ("Zydus IA-1 Jan-2026") become college, date and exam; the full name stays as "more".
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], NTH = ['', '1st', '2nd', '3rd'];
const DATE = new RegExp(`(?:\\b(\\d{1,2}) )?\\b(${MONTHS.join('|')})[- ]\\d{4}\\b`), tokens = s => s.toLowerCase().match(/[\p{L}\d]+/gu) || [];
const PLAIN = new Set(tokens(`university college medical zydus gmers mch mc dahod godhra single paper assessment exam i ii date session ${MONTHS.join(' ')}`));
export function paperParts(p) {
  const label = p.label.replace(/\bIA-(\d)/, (_, n) => NTH[n] + ' Internal').replace(/\bIA\b/, 'Internal').replace(/\bTerm-(\d)/, (_, n) => NTH[n] + ' Term'), day = label.match(DATE)?.[1];
  const exam = label.replace(/^(University|Univ|Zydus|GMERS)\b/, '').replace(DATE, '').replace('(year not given)', '').replace(/\bP-(I+)\b/, 'Paper $1').replace(/\s+/g, ' ').replace(` ${p.year}`, '').replace(/(\S) Paper (?=I)/, '$1, Paper ').replace(/^ ?\((.*)\)$/, '$1').trim();
  const known = new Set([...PLAIN, ...tokens(exam), String(p.year)]), more = [tokens(p.name).some(t => !known.has(t)) ? p.name : '', /^\d|\(/.test(p.date) ? p.date : ''].filter(Boolean).join(' · ');
  return { inst: p.inst, uni: p.university, when: p.month ? `${day ? day + ' ' : ''}${MONTHS[p.month - 1]}` : '', exam: exam && exam[0].toUpperCase() + exam.slice(1), more };
}
/** [{year, n, papers}], newest first; year 0 holds the papers whose year the file does not give. */
export function history(q) {
  const by = new Map(), at = y => by.get(y) || by.set(y, { year: y, n: 0, unnamed: 0, papers: [] }).get(y);
  for (const a of q.asked) { const p = q.subject.paper.get(a.paper), g = at(p.year || 0); g.n += a.times || 1; g.papers.push({ a, month: p.month || 0, ...paperParts(p) }); }
  if (q.unnamed) { const g = at(0); g.n += q.unnamed; g.unnamed = q.unnamed; }
  for (const g of by.values()) g.papers.sort((a, b) => b.month - a.month);
  return [...by.values()].sort((a, b) => b.year - a.year);
}
export const uniTimes = q => sum(q.asked, a => q.subject.paper.get(a.paper).university ? a.times || 1 : 0);
