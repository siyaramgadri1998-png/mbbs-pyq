// Pieces of page: each function returns HTML text.
import { TYPES, LEVELS, history, uniTimes } from './data.js';
import { store } from './store.js';
export const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const nf = n => n.toLocaleString('en-IN');
export const plural = (n, w) => `${nf(n)} ${w}${n === 1 ? '' : 's'}`;
export const times = n => n === 1 ? 'once' : `${nf(n)} times`;
const P = {
  home: '<path d="M3 11l9-8 9 8M5 9.5V20h5v-6h4v6h5V9.5"/>', find: '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5L16 16"/>', again: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-8M21 20H3"/>',
  star: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.500 9.700l5.900-.800z"/>', tick: '<path d="M4.500 12.500l5 5 10-11"/>', back: '<path d="M15 5l-7 7 7 7"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  sun: '<circle cx="12" cy="12" r="4.200"/><path d="M12 2.500v2M12 19.500v2M2.500 12h2M19.500 12h2M5.300 5.300l1.400 1.400M17.300 17.300l1.400 1.400M5.300 18.700l1.400-1.400M17.300 6.700l1.400-1.400"/>', moon: '<path d="M20 14.500A8.500 8.500 0 0 1 9.500 4a8.500 8.500 0 1 0 10.500 10.500z"/>', big: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>', go: '<path d="M9 5l7 7-7 7"/>',
};
export const icon = n => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[n]}</svg>`;
const share = qs => { const d = qs.filter(q => store.done.has(q.id)).length; return { d, n: qs.length, p: qs.length ? d / qs.length : 0 }; };
export function ring(qs, size = 52) {
  const { d, n, p } = share(qs), r = size / 2 - 3, c = 2 * Math.PI * r;
  return `<span class="ring${p === 1 ? ' full' : ''}" style="--s:${size}px" role="img" aria-label="${d} of ${n} done"><svg viewBox="0 0 ${size} ${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${r}"/>${d ? `<circle class="v" cx="${size / 2}" cy="${size / 2}" r="${r}" stroke-dasharray="${c}" stroke-dashoffset="${c * (1 - p)}"/>` : ''}</svg>${p === 1 ? icon('tick') : Math.floor(p * 100) + '%'}</span>`;
}
export const stats = a => `<div class="stats">${a.map(([n, t]) => `<div><b class="num"${typeof n === 'number' ? ` data-n="${n}"` : ''}>${typeof n === 'number' ? nf(n) : n}</b><span>${t}</span></div>`).join('')}</div>`;
export const level = (c, colors) => `<span class="lvl"><i style="background:${colors[c.level]}"></i>${c.level ? LEVELS[c.level] + ' importance' : 'Not asked yet'}</span>`;
export const crumbs = a => a.map(([t, h]) => h ? `<a href="${h}">${esc(t)}</a>` : `<span>${esc(t)}</span>`).join('');
export const select = (name, label, val, opts, act = 'filter') => `<label class="sel${val ? ' on' : ''}"><span>${label}</span><select data-ch="${act}" name="${name}">${opts.map(([v, t]) => `<option value="${esc(v)}"${String(v) === String(val) ? ' selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`;

const marksText = q => q.marksText ? (/[^\d\s/]/.test(q.marksText) || q.marks.length > 1 ? `Marks: ${q.marksText}` : `${q.marksText} mark${q.marksText === '1' ? '' : 's'}`) : 'Marks not given';
/** The exam years of the subject, with how often the question came in each. */
export const strip = (q, ramp) => { const ys = q.subject.examYears, m = Math.max(...Object.values(q.byYear), 1); return `<div class="strip" role="img" aria-label="Asked in ${esc(Object.entries(q.byYear).map(([y, n]) => `${y}: ${n}`).join(', ') || 'years not given')}">${ys.map(y => { const n = q.byYear[y] || 0; return `<div><b${n ? ` style="${ramp(n / Math.max(m, 3))}"` : ''}>${n || '–'}</b>${y}</div>`; }).join('')}</div>`; };
const place = t => esc(t.replace(/^([IVAB]+)-(?=\d)/, 'Section $1, Q.').replace(/^Sec /, 'Section '));
const marksOf = m => m === '?' ? 'marks not clear' : m === '1' ? '1 mark' : esc(m.replace(/^([^\s(]+)( \(.*\))?$/, '$1 marks$2'));
/** Every paper the question came in, year by year. */
const facts = a => [/^#/.test(a.paper) && `Paper ${esc(a.paper)}`, a.place && place(a.place), a.style && esc(a.style), a.marks && marksOf(a.marks)].filter(Boolean).join(' · ');   // Pathology questions point to papers by their # number
const timeline = q => `<ol class="tl">${history(q).map(g => `<li><h4><b class="num">${g.year || 'Year not given'}</b><span>${times(g.n)}</span></h4><ul>${g.papers.map(p => `<li${p.uni ? ' class="uni"' : ''}><span class="mon">${p.when || '–'}</span><div><p class="pp"><b>${esc(p.inst)}</b>${p.exam ? `<span>${esc(p.exam)}</span>` : ''}${p.a.times > 1 ? `<span>${p.a.times} times</span>` : ''}</p>${facts(p.a) ? `<p class="pq">${facts(p.a)}</p>` : ''}${p.a.wording && p.a.wording !== q.text ? `<p class="pw">“${esc(p.a.wording)}”</p>` : ''}${p.more ? `<p class="pm">${esc(p.more)}</p>` : ''}</div></li>`).join('')}${g.unnamed ? `<li><span class="mon">–</span><div><p class="pq">${times(g.unnamed)[0].toUpperCase() + times(g.unnamed).slice(1)} in papers the file does not name</p></div></li>` : ''}</ul></li>`).join('')}</ol>`;
const hl = (text, words) => { let h = esc(text); for (const w of words) if (w.length > 1) h = h.replace(new RegExp(`(?![^<]*>)(${esc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})(?![^&]{0,5};)`, 'gi'), '<mark>$1</mark>'); return h; };
/** A question with its history. In a list a tap opens the papers; with `open` they are shown at once, after the picture. */
export function question(q, { where, noText, words = [], ramp, open, pic = '' }) {
  const s = store.saved.has(q.id), d = store.done.has(q.id), uni = uniTimes(q), col = q.times - uni - (q.unnamed || 0);
  const head = `${noText ? '' : `<p class="t">${hl(q.text, words)}</p>`}<div class="ask">${noText ? '' : `<b class="num">${q.times}×</b>`}<p>Asked ${times(q.times)}<small>${[uni && `${uni} University`, col && `${col} college`, q.unnamed && `${q.unnamed} not named`].filter(Boolean).join(' · ')}</small></p></div>
${strip(q, ramp)}${q.unknownYear ? `<p class="n">${q.unknownYear === q.times ? 'Year' : `${times(q.unknownYear)[0].toUpperCase() + times(q.unknownYear).slice(1)}, year`} not given in the file.</p>` : ''}<div class="meta"><span>${esc(q.style || TYPES[q.type])}</span><span>${esc(marksText(q))}</span></div>`;
  const rest = `${pic}${q.note ? `<p class="n">${esc(q.note)}</p>` : ''}${q.marksNote ? `<p class="n">Marks: ${esc(q.marksNote)}</p>` : ''}${open ? '<h3 class="th">Years and papers</h3>' : ''}${timeline(q)}`;
  return `<article class="q" data-q="${esc(q.id)}" data-y="${q.subject.year.no}">${where ? `<a class="where" href="#/c/${q.chapter.id}/${q.topic.id}"><i></i>${esc(q.subject.name)} › ${esc(q.chapter.short)}</a>` : ''}
${open ? head + rest : `<details><summary>${head}<span class="see">Years and papers</span></summary>${rest}</details>`}
<div class="acts"><button class="act tick" data-act="done" aria-pressed="${d}">${icon('tick')}<span>${d ? 'Done' : 'Mark done'}</span></button><button class="act star" data-act="save" aria-pressed="${s}">${icon('star')}<span>${s ? 'Bookmarked' : 'Bookmark'}</span></button></div></article>`;
}
