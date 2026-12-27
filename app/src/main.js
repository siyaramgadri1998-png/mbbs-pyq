import * as D from './data.js';
import * as G from './scene.js';
import { modelFor, SUBJECT_MODEL } from './models-map.js';
import { store, load, save, backup, restore } from './store.js';
import { esc, nf, plural, times, icon, ring, stats, level, crumbs, select, question } from './ui.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const json = id => JSON.parse(document.getElementById(id).textContent);
const pics = json('pics'), db = D.build(json('data'), pics), root = document.documentElement, view = $('#view'), solo = db.solo, yearOf = n => db.years.find(y => y.no === n);   // solo: the number of the year when this file holds only one
const quiet = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
for (const c of db.chapters) { const s = c.name.split(/ [(—]|, | \/ /)[0]; c.short = s.length > 34 ? s.slice(0, 32).trimEnd() + '…' : s; }
load(db.question);

/* ---------- theme and 3D ---------- */
const HUE = { dark: ['', '#FF5C8A', '#8B6CFF', '#FFB020'], light: ['', '#D6336C', '#6A48E0', '#C07A00'] };
const KIND = { dark: { LAQ: '#E0447A', SAQ: '#7E5CF5', VSAQ: '#C98500', Essay: '#1FA884' }, light: { LAQ: '#D6336C', SAQ: '#6A48E0', VSAQ: '#B87400', Essay: '#0E8F6E' } };
const theme = () => store.theme || 'dark', hue = no => HUE[theme()][no], css = c => '#' + c.getHexString();
// One hue from weak to strong. 0 = nothing.
const LOW = { dark: '#5C4270', light: '#E9D5DF' }, ramp3 = no => k => G.mix(LOW[theme()], hue(no), k <= 0 ? 0 : .22 + .78 * Math.min(1, k));
const cell = no => k => { const c = ramp3(no)(k), l = .2126 * c.r + .7152 * c.g + .0722 * c.b; return `background:${css(c)};color:${l > .2 ? '#1B0F24' : '#FFF6EC'}`; };
const levels = no => theme() === 'dark' ? ['#4A3259', css(G.mix('#5C4270', hue(no), .12)), css(G.mix('#5C4270', hue(no), .5)), css(G.col(hue(no)))] : ['#DCC8D2', css(G.mix('#D9BFCD', hue(no), .06)), css(G.mix('#E3C6D3', hue(no), .5)), css(G.col(hue(no)))];
let has3D = null;
const lite = () => store.lite === true || has3D === false;
function need3D() {
  if (lite()) return false;
  if (has3D === null) { has3D = G.start(why => { if (why === 'slow' && store.lite === false) return; if (why === 'lost') has3D = false; store.lite = true; save(); toast('3D is slow on this phone, so Lite mode is on. You can change it in Saved.'); render(true); }); if (has3D) paint3D(); }
  return has3D;
}
// The page is drawn first; the 3D scene is built right after, so reading never waits for it.
function in3D(f) { const p = page; if (!lite()) setTimeout(() => { if (page !== p) return; if (need3D()) f(); else render(true); }, 40); }
function paint3D() { const s = getComputedStyle(root), v = n => s.getPropertyValue(n).trim(); G.look({ light: theme() === 'light', panel: v('--panel'), text: v('--text') }); }
function setTheme() { root.dataset.theme = theme(); $('meta[name=theme-color]').content = theme() === 'dark' ? '#1B0F24' : '#FFF3E4'; root.classList.toggle('lite', lite()); if (has3D) paint3D(); }

/* ---------- pictures: kept as text in the offline file, as files online ---------- */
const urls = new Map();
const parsed = new Promise(ok => document.readyState === 'loading' ? addEventListener('DOMContentLoaded', ok) : ok());
async function picUrl(key) {
  if (urls.has(key)) return urls.get(key);
  const draw = key.startsWith('d:'), id = 'p-' + key.replace(':', '-'); if (!root.hasAttribute('data-online') && !document.getElementById(id)) await parsed;
  const el = document.getElementById(id), name = key.replace('d:', '') + (draw ? '.svg' : '.webp');
  const u = el ? (draw ? 'data:image/svg+xml,' + encodeURIComponent(el.textContent) : 'data:image/webp;base64,' + el.textContent) : 'pics/' + name; urls.set(key, u); return u;
}
const picInfo = key => { if (key.startsWith('d:')) { const [h, title] = pics.drawings[key.slice(2)]; return { w: 720, h, title, alt: 'Diagram: ' + title, caption: '', credit: 'Diagram drawn for this site', drawn: 1 }; } const f = pics.files[key]; return { ...f, credit: `OpenStax, ${f.book}. ${f.credit ? f.credit[0].toUpperCase() + f.credit.slice(1) + '. ' : ''}CC BY-NC-SA 4.0` }; };
const slide = key => { const p = picInfo(key); return `<button class="slide${p.drawn ? ' d' : ''}" data-act="zoom" data-pic="${esc(key)}" aria-label="Open picture: ${esc(p.title)}"><img data-src="${esc(key)}" width="${p.w}" height="${p.h}" alt="${esc(p.alt)}"><span class="lab"><span>${esc(p.title)}</span>${icon('big')}</span></button>`; };
function hydrate(el = view) { for (const i of $$('img[data-src]', el)) { const k = i.dataset.src; delete i.dataset.src; i.onerror = () => (i.closest('.tilt') || i.closest('.slide')).remove(); picUrl(k).then(u => i.src = u); } }

/* ---------- router ---------- */
let page = null, moved = false, focusBack = null; const scrolls = {}, open = new Set(), S = { search: { q: '' }, top: { scope: '', exam: '' }, trends: {}, marks: {} };
const go = h => { moved = true; if (location.hash === h) render(); else location.hash = h; };
const parts = () => decodeURIComponent(location.hash.replace(/^#\/?/, '')).split('/');
addEventListener('click', e => { if (e.target.closest('a[href^="#/"]')) moved = true; }, true);
addEventListener('scroll', () => { if (page) scrolls[page.hash] = scrollY; $('#bar').classList.toggle('on', scrollY > 6); }, { passive: true });
addEventListener('hashchange', () => { closeZoom(); const fresh = moved; moved = false; render(!fresh); });
const ROUTES = { '': home, y: home, s: subject, trends, marks, c: chapter, top: most, search: find, saved, credits };
const NAV = [['#/', 'home', 'Home', ['', 'y', 's', 'c', 'marks']], ['#/search', 'find', 'Search', ['search']], ['#/top', 'again', 'Repeated', ['top']], ['#/trends', 'chart', 'Trends', ['trends']], ['#/saved', 'star', 'Saved', ['saved', 'credits']]];
function render(back) {
  const [r, ...a] = parts(), f = ROUTES[r] || home, hash = location.hash || '#/';
  if (page?.stay?.(r, a)) { page.hash = hash; return; }
  G.hide(); page = { hash, r }; view.dataset.y = ''; root.classList.toggle('lite', lite()); f(...a);
  $('#nav').innerHTML = NAV.map(([h, i, t, on]) => `<a href="${h}"${on.includes(ROUTES[r] ? r : '') ? ' aria-current="page"' : ''}>${icon(i)}${t}</a>`).join('');
  $('#nav').dataset.y = $('#bar').dataset.y = view.dataset.y; hydrate(); count(); scrollTo(0, back === true ? scrolls[hash] || 0 : page.y ?? 0); if (!back) view.focus({ preventScroll: true });
}
function bar(items) {
  const sw = `<button class="ib" data-act="theme" aria-label="Change to ${theme() === 'dark' ? 'light' : 'dark'} theme">${icon(theme() === 'dark' ? 'sun' : 'moon')}</button>`;
  $('#bar').innerHTML = `<div class="wrap">${items ? `<button class="ib" data-act="back" aria-label="Back">${icon('back')}</button><div class="crumb">${crumbs(innerWidth < 700 ? items.slice(-2) : items)}</div>` : '<a class="brand" href="#/">MBBS PYQ <i>by @Siyaram1998</i></a>'}${sw}</div>`;
  document.title = (items ? items.at(-1)[0] + ' · ' : '') + `${solo ? yearOf(solo).name + ' ' : ''}MBBS PYQ by @Siyaram1998`;
}
$('#foot').innerHTML = `Made by <b>@siyaram1998</b><br><a href="#/credits">Picture credits</a>`;
const paint = html => { view.innerHTML = `<div class="wrap">${html}</div>`; };
/** Puts a list on the page 24 at a time; more is added when the end comes near. */
function list(el, qs, draw) {
  el.innerHTML = ''; let i = 0, seen; const add = () => { el.insertAdjacentHTML('beforeend', qs.slice(i, i += 24).map(draw).join('')); hydrate(el); el.nextElementSibling?.classList.contains('more') && el.nextElementSibling.remove(); seen?.disconnect(); if (i < qs.length) { el.insertAdjacentHTML('afterend', `<button class="btn more">Show more (${nf(qs.length - i)} left)</button>`); const b = el.nextElementSibling; b.onclick = add; seen = new IntersectionObserver(e => e[0].isIntersecting && add(), { rootMargin: '900px' }); seen.observe(b); } };
  el.nextElementSibling?.classList.contains('more') && el.nextElementSibling.remove(); add();
}
const card = o => q => question(q, { where: true, ramp: cell(q.subject.year.no), ...o });
function count() { if (quiet()) return; for (const b of $$('[data-n]', view)) { const n = +b.dataset.n, t0 = performance.now(), step = t => { const k = Math.min(1, (t - t0) / 600); b.textContent = nf(Math.round(n * (1 - (1 - k) ** 3))); if (k < 1 && b.isConnected) requestAnimationFrame(step); }; if (n > 9) requestAnimationFrame(step); } }

/* ---------- home and year ---------- */
const subjectRow = s => `<a class="srow" href="#/s/${s.id}"><span class="grow"><b>${esc(s.name)}</b><small>${plural(s.questions.length, 'question')}, asked ${times(s.times)}</small></span>${ring(s.questions)}</a>`;
const yearList = no => `<div class="years${no ? ' one' : ''}">${db.years.filter(y => !no || y.no === no).map(y => `<section class="year panel" data-y="${y.no}"><h2>${esc(y.name)}</h2>${y.subjects.map(subjectRow).join('')}</section>`).join('')}</div>${no && !solo ? '<div class="row" style="justify-content:center;margin-top:16px"><a class="btn" href="#/">All years</a></div>' : ''}`;
function home(y) {
  const no = solo || +y || 0, yr = yearOf(no); view.dataset.y = no || '';
  const head = n => n && !solo ? `<h1>${esc(yearOf(n).name)}</h1><p>${esc(yearOf(n).subjects.map(s => s.name).join(', '))}</p>` : `<h1>${solo ? esc(yr.name) : 'See what comes again and again'}</h1><p>${plural(db.questions.length, 'question')} from ${db.subjects.length} subjects, asked ${times(db.subjects.reduce((a, s) => a + s.times, 0))}.</p>`;
  bar(no && !solo ? [['Home', '#/'], [yr.name]] : null);
  paint(`<div class="hero">${head(no)}</div>${lite() ? '' : `<div class="stage${innerWidth < 700 && !solo ? ' tall' : ''}" style="--h:${innerWidth < 700 ? solo ? '44svh' : '68svh' : '58svh'}" id="st"></div><p class="hint">Drag to turn. Tap a ${solo ? '' : 'year or a '}subject.</p>`}<p class="by">Made by <b>@siyaram1998</b></p><div id="yl">${yearList(no)}</div>`);
  in3D(() => { const v = G.homeScene({ years: db.years.map(y => ({ no: y.no, name: y.name, color: hue(y.no), subjects: y.subjects.map(s => ({ id: s.id, name: s.name, model: SUBJECT_MODEL[s.id] })) })), focus: no, onYear: n => solo || go('#/y/' + n), onSubject: id => go('#/s/' + id) }); G.show($('#st'), v); page.v = v; });
  // Going between Home and a year keeps the scene and only moves the camera.
  page.stay = (r, a) => { if (r !== '' && r !== 'y' || !page.v) return false; const n = solo || (r === 'y' ? +a[0] || 0 : 0); page.v.focusOn(n); view.dataset.y = $('#nav').dataset.y = $('#bar').dataset.y = n || ''; bar(n && !solo ? [['Home', '#/'], [yearOf(n).name]] : null); $('.hero').innerHTML = head(n); $('#yl').innerHTML = yearList(n); return true; };
}

/* ---------- subject ---------- */
const tabs = (s, on) => `<nav class="chips" aria-label="${esc(s.name)}">${[['s', 'Chapters'], ['trends', 'Trends'], ['marks', 'Marks'], ['top', 'Repeated']].map(([r, t]) => `<a class="chip" href="#/${r}/${s.id}"${r === on ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>`;
const path = (s, ...more) => [[s.year.name, solo ? '#/' : '#/y/' + s.year.no], more.length ? [s.name, '#/s/' + s.id] : [s.name], ...more];
const about = s => `<details class="about"><summary>About this data</summary><ul>${s.notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul></details>`;
const NAMES = ['Not asked', 'Low', 'Medium', 'High'];
function subject(id) {
  const s = db.subject.get(id); if (!s) return home(); view.dataset.y = s.year.no; bar(path(s)); const L = levels(s.year.no);
  const legend = `<div class="legend">${[3, 2, 1, 0].filter(l => s.chapters.some(c => c.level === l)).map(l => `<span><i style="background:${L[l]}"></i>${NAMES[l]}${l ? ' importance' : ''}</span>`).join('')}</div>`;
  paint(`<div class="row" style="padding:8px 0 14px"><h1 class="grow">${esc(s.name)}</h1>${ring(s.questions, 64)}</div>${tabs(s, 's')}
<div style="margin:16px 0">${stats([[s.questions.length, 'questions'], [s.times, 'times asked'], [s.chapters.length, 'chapters'], [s.paperCount, 'papers']])}</div>
<div class="two"><div class="stick">${lite() ? '' : `<div class="stage" id="st"></div>`}${legend}<p class="hint">${lite() ? '' : 'Height is times asked. Drag to turn, tap a tower.'}</p><div class="panel picked" id="pk"></div></div>
<div><h2>Chapters by times asked</h2><ol class="rank">${s.ranked.map(c => `<li><a href="#/c/${c.id}"><span class="no">${c.rank}</span><span class="nm">${esc(c.name)}</span><span class="ct">${c.times}</span><span class="bar"><i style="width:${c.times / s.maxTimes * 100}%;background:${L[c.level]}"></i></span><span class="sb">${c.questions.length ? `${plural(c.questions.length, 'question')}${c.questions.some(q => store.done.has(q.id)) ? `, ${c.questions.filter(q => store.done.has(q.id)).length} done` : ''}` : 'No question in any paper yet'}</span></a></li>`).join('')}</ol>${about(s)}</div></div>`);
  const pick = c => { $('#pk').innerHTML = `<div class="grow"><b>${esc(c.name)}</b><span class="muted">${c.times ? `Asked ${times(c.times)}, ${plural(c.questions.length, 'question')}` : 'Not asked yet'}</span><br>${level(c, L)}</div><button class="btn main" id="op">Open</button>`; $('#op').onclick = () => page.v ? page.v.open(s.ranked.indexOf(c)) : go('#/c/' + c.id); page.picked = c; };
  const was = S.city === undefined || S.citySubject !== id ? 0 : S.city;
  in3D(() => { page.v = G.cityScene({ chapters: s.ranked, color: hue(s.year.no), levelColor: L, selected: was, onPick: c => { S.city = s.ranked.indexOf(c); S.citySubject = id; pick(c); }, onOpen: c => go('#/c/' + c.id) }); G.show($('#st'), page.v); });
  pick(s.ranked[was]);
}

/* ---------- trends ---------- */
const subjectSelect = (val, act, all) => select('subject', 'Subject', val, [...(all ? [['', 'All subjects']] : []), ...db.subjects.map(s => [s.id, s.name])], act);
function trends(id) {
  const s = db.subject.get(id) || db.subject.get(S.trends.id) || db.subjects[0], st = S.trends; if (st.id !== s.id) Object.assign(st, { id: s.id, at: 0, sel: null }); st.flat ??= false;
  view.dataset.y = s.year.no; bar(path(s, ['Trends'])); const no = s.year.no, years = [...s.examYears, ...(s.chapters.some(c => D.inYear(c, 'none')) ? ['none'] : [])], used = s.ranked.filter(c => c.times), maxN = Math.max(...used.flatMap(c => years.map(y => D.inYear(c, y)))), STEP = 10, r = ramp3(no);
  const flat = st.flat || lite();
  paint(`<div class="row" style="padding:8px 0 12px"><h1 class="grow">What comes when</h1></div><div class="row">${subjectSelect(s.id, 'go-trends')}${lite() ? '' : `<button class="chip" data-act="flat" aria-pressed="${flat}">${flat ? 'Show 3D' : 'Show 2D table'}</button>`}</div>
<div class="two" style="margin-top:14px"><div class="stick" id="tv"></div><div id="tq"></div></div>`);
  const show = (c, y) => { st.sel = [c.id, y]; const qs = c.questions.filter(q => y === 'none' ? q.unknownYear : q.byYear[y]).sort((a, b) => (b.byYear[y] || 0) - (a.byYear[y] || 0) || b.times - a.times), n = D.inYear(c, y);
    $('#tq').innerHTML = `<h2>${esc(c.name)}</h2><p class="muted" style="margin:4px 0 12px" id="tn">${y === 'none' ? 'Papers without a year' : 'In ' + y}: ${n ? `asked ${times(n)}, ${plural(qs.length, 'question')}` : 'not asked'}</p><div class="list"></div>`; list($('#tq .list'), qs, card({ where: false })); };
  const draw = () => {
    if (flat) { $('#tv').innerHTML = `<div class="heat" tabindex="0" aria-label="Times asked, chapter by exam year"><table><thead><tr><th>Chapter</th>${years.map(y => `<th scope="col">${y === 'none' ? 'No year' : y}</th>`).join('')}</tr></thead><tbody>${used.map(c => `<tr><th scope="row">${esc(c.short)}</th>${years.map(y => { const n = D.inYear(c, y); return `<td>${n ? `<button data-c="${c.id}" data-yr="${y}" style="${cell(no)(n / maxN)}" aria-pressed="false" aria-label="${esc(c.name)}, ${y}: ${n}">${n}</button>` : '<span>–</span>'}</td>`; }).join('')}</tr>`).join('')}</tbody></table></div>`;
      $('#tv').onclick = e => { const b = e.target.closest('[data-c]'); if (!b) return; $$('[aria-pressed=true]', $('#tv')).forEach(x => x.ariaPressed = 'false'); b.ariaPressed = 'true'; show(db.chapter.get(b.dataset.c), b.dataset.yr); if (innerWidth < 1000) $('#tq').scrollIntoView({ behavior: quiet() ? 'auto' : 'smooth', block: 'start' }); }; }
    else { const rows = rowsNow();
      $('#tv').innerHTML = `<div class="stage" id="st" style="--h:54svh"></div><div class="pager"><button class="btn" data-pg="-1"${st.at ? '' : ' disabled'} aria-label="Earlier chapters">${icon('back')}</button><span class="muted" style="text-align:center">Chapters ${st.at + 1} to ${st.at + rows.length} of ${used.length}<br>most asked first</span><button class="btn" data-pg="1"${st.at + STEP < used.length ? '' : ' disabled'} aria-label="Next chapters">${icon('go')}</button></div>`;
      $('#tv').onclick = e => { const b = e.target.closest('[data-pg]'); if (b) { st.at += STEP * b.dataset.pg; draw(); } };
      G.hide(); page.v = null; page.rows = rows; page.years = years; in3D(() => { page.v = G.landScene({ rows: rows.map(c => ({ label: esc(c.short.length > 19 ? c.short.slice(0, 18).trimEnd() + '…' : c.short), cells: years.map(y => D.inYear(c, y)) })), years, ramp: (k, n) => n ? r(k) : G.col(theme() === 'dark' ? '#46305A' : '#EAD8DF'), maxN, color: hue(no), onPick: (i, k) => show(rows[i], years[k]) }); G.show($('#st'), page.v); aim(); }); }
  };
  const aim = () => { const i = rowsNow().findIndex(c => c.id === st.sel?.[0]); if (i >= 0) page.v.choose(i * years.length + years.findIndex(x => String(x) === String(st.sel[1]))); }, rowsNow = () => used.slice(st.at, st.at + STEP);
  draw();
  const top = used.flatMap(c => years.map(y => [c, y, D.inYear(c, y)])).sort((a, b) => b[2] - a[2])[0]; let [c, y] = st.sel ? [db.chapter.get(st.sel[0]), st.sel[1]] : top; show(c, y);
}

/* ---------- marks split ---------- */
function marks(id) {
  const s = db.subject.get(id), pool = s ? s.questions : db.questions, st = S.marks; if (st.id !== (id || '')) Object.assign(st, { id: id || '', type: '' });
  view.dataset.y = s ? s.year.no : ''; bar(s ? path(s, ['Marks split']) : [['Home', '#/'], ['Marks split']]);
  const K = KIND[theme()], pct = n => { const p = n / pool.length * 100; return (p && p < 1 ? '<1' : Math.round(p)) + '%'; }, kinds = D.countTypes(pool).map(t => ({ ...t, color: K[t.type], pct: pct(t.n) }));
  paint(`<div class="row" style="padding:8px 0 12px"><h1 class="grow">Marks split</h1></div><div class="row">${subjectSelect(id || '', 'go-marks', true)}</div><div class="two" style="margin-top:14px"><div class="stick">${lite() ? donut(kinds, pool.length) : '<div class="stage" id="st" style="--h:44svh"></div>'}
<div class="kinds">${kinds.filter(k => k.n || k.type !== 'Essay').map(k => `<button class="kind" data-kind="${k.type}" aria-pressed="false"${k.n ? '' : ' disabled'}><i style="background:${k.color}"></i>${k.name}<b class="num">${nf(k.n)}</b><span class="muted">${k.pct}</span></button>`).join('')}<div class="kind" style="color:var(--muted)"><i style="background:var(--line)"></i>MCQs<b class="num">0</b><span>none in the files</span></div></div></div><div><h2 id="mt"></h2><div class="list" style="margin-top:12px"></div></div></div>`);
  const pick = t => { st.type = t; $$('.kind[data-kind]').forEach(b => b.ariaPressed = String(b.dataset.kind === t)); $$('.donut path').forEach(p => p.style.opacity = !t || p.dataset.kind === t ? 1 : .35); const qs = pool.filter(q => !t || q.type === t).sort(D.byTimes); $('#mt').textContent = `${t ? D.TYPES[t] + ' questions' : 'All questions'} (${nf(qs.length)})`; list($('.list', view), qs, card()); page.v?.choose(t); };
  view.onclick = e => { const b = e.target.closest('[data-kind]'); if (b && page.r === 'marks') pick(b.dataset.kind === st.type ? '' : b.dataset.kind); };
  in3D(() => { page.v = G.ringScene({ parts: kinds, onPick: pick, selected: st.type }); G.show($('#st'), page.v); });
  pick(st.type);
}
function donut(kinds, total) { let a = -Math.PI / 2; const p = (r, t) => [100 + r * Math.cos(t), 100 + r * Math.sin(t)].map(x => x.toFixed(2)).join(' ');
  return `<svg class="donut" viewBox="0 0 200 200" role="img" aria-label="${esc(kinds.map(k => `${k.name} ${k.n}`).join(', '))}">${kinds.filter(k => k.n).map(k => { const l = Math.min(k.n / total, .9999) * Math.PI * 2, b = a + l, big = l > Math.PI ? 1 : 0, d = `M${p(94, a)}A94 94 0 ${big} 1 ${p(94, b)}L${p(56, b)}A56 56 0 ${big} 0 ${p(56, a)}Z`; a = b; return `<path d="${d}" fill="${k.color}" stroke="var(--bg)" stroke-width="2" data-kind="${k.type}"/>`; }).join('')}<text x="100" y="100" text-anchor="middle" font-size="27" font-weight="800" fill="currentColor">${nf(total)}</text><text x="100" y="118" text-anchor="middle" font-size="12" fill="currentColor">questions</text></svg>`; }

/* ---------- chapter ---------- */
const topicDone = t => t.questions.every(q => store.done.has(q.id));
const topicBody = t => { const one = t.questions.length === 1 && t.questions[0].text === t.title; return `<div class="body">${t.questions.map((q, i) => question(q, { noText: one, open: true, pic: !i && t.pic ? slide(t.pic) : '', ramp: cell(q.subject.year.no) })).join('')}</div>`; };
const topicHead = t => `<button data-act="topic" aria-expanded="${open.has(t.id)}">${topicDone(t) ? icon('tick').replace('class="i"', 'class="i tick"') : ''}<h3>${esc(t.title)}</h3><span class="x num">${t.times}×${t.questions.length > 1 ? `<small>${t.questions.length} forms</small>` : ''}</span></button>`;
function chapter(id, tid) {
  const c = db.chapter.get(id); if (!c) return home(); const s = c.subject, no = s.year.no; view.dataset.y = no; bar(path(s, [c.short])); if (tid && c.topics.some(t => t.id === tid)) open.add(tid);
  const last = D.lastAsked(c.questions), uni = c.questions.reduce((n, q) => n + q.asked.reduce((m, a) => m + (s.paper.get(a.paper).university ? a.times || 1 : 0), 0), 0), i = s.chapters.indexOf(c), nx = s.chapters[i + 1], pv = s.chapters[i - 1];
  paint(`<div class="chead"><div class="tilt idle" id="tl">${slide(c.pic)}</div><div><h1 style="margin-top:4px">${esc(c.name)}</h1><p style="margin-top:8px">${level(c, levels(no))} <span class="muted" style="font-size:14px">· rank ${c.rank} of ${s.chapters.length}</span></p>
<div class="facts"><div>${c.times ? stats([[c.times, 'times asked'], [c.questions.length, 'questions'], [c.topics.length, 'topics'], ...(uni ? [[uni, 'in university papers']] : []), ...(last ? [[String(last), 'last asked']] : [])]) : '<p class="muted">No question from this chapter in any of the papers yet.</p>'}</div>${lite() ? '' : '<div class="stage" id="st"></div>'}</div></div></div>
${c.times ? `<div class="sec"><div class="row" style="margin-bottom:12px"><h2 class="grow">Topics by times asked</h2><span id="cr">${ring(c.questions, 60)}</span></div><div class="gap" id="ts">${c.topics.map(t => `<section class="topic${topicDone(t) ? ' done' : ''}" data-t="${t.id}">${topicHead(t)}${open.has(t.id) ? topicBody(t) : ''}</section>`).join('')}</div></div>` : ''}
<div class="row" style="margin-top:22px">${pv ? `<a class="btn grow" href="#/c/${pv.id}">${icon('back')}${esc(pv.short)}</a>` : ''}${nx ? `<a class="btn grow" href="#/c/${nx.id}">${esc(nx.short)}${icon('go')}</a>` : ''}</div>`);
  const tl = $('#tl'), tilt = e => { const b = tl.getBoundingClientRect(); tl.classList.remove('idle'); tl.style.setProperty('--ry', ((e.clientX - b.left) / b.width - .5) * 14 + 'deg'); tl.style.setProperty('--rx', ((e.clientY - b.top) / b.height - .5) * -10 + 'deg'); };
  if (!quiet()) { tl.onpointermove = tilt; tl.onpointerleave = tl.onpointercancel = () => { tl.style.setProperty('--ry', '0deg'); tl.style.setProperty('--rx', '0deg'); setTimeout(() => tl.classList.add('idle'), 260); }; }
  in3D(() => { page.v = G.objectScene(modelFor(c)); G.show($('#st'), page.v); });
  if (tid) requestAnimationFrame(() => { const t = $(`[data-t="${tid}"]`); if (t && !scrolls[page.hash]) t.scrollIntoView({ block: 'start' }); });
}
function refreshChapter() { const c = db.chapter.get(parts()[1]); if (page.r !== 'c' || !c) return; $('#cr').innerHTML = ring(c.questions, 60); for (const el of $$('[data-t]', view)) { const t = c.topics.find(t => t.id === el.dataset.t); el.classList.toggle('done', topicDone(t)); $('button', el).outerHTML = topicHead(t); } }
function cheer(c) {
  toast(`Chapter complete: ${c.short}`); page.v?.cheer?.(); if (quiet()) return; const at = ($('#cr') || view).getBoundingClientRect(), x = at.left + at.width / 2, y = Math.min(innerHeight * .6, Math.max(120, at.top + at.height / 2)), K = ['#FF5C8A', '#8B6CFF', '#FFB020', '#3DDCB0'];
  for (let i = 0; i < 34; i++) { const b = document.createElement('i'); b.className = 'bit'; b.style.cssText = `left:${x}px;top:${y}px;background:${K[i % 4]};${i % 3 ? 'border-radius:50%' : ''}`; document.body.append(b); const a = i / 34 * 6.28, r = 90 + i % 5 * 34; b.animate([{ transform: 'scale(.3)' }, { transform: `translate(${Math.cos(a) * r}px,${Math.sin(a) * r - 30}px) scale(1.1)`, offset: .6 }, { transform: `translate(${Math.cos(a) * r * 1.1}px,${Math.sin(a) * r + 60}px) rotate(200deg) scale(0)`, opacity: 0 }], { duration: 690, easing: 'cubic-bezier(.2,.7,.4,1)' }).onfinish = () => b.remove(); }
}

/* ---------- most repeated ---------- */
function most(scope) {
  const st = S.top; if (scope !== undefined) st.scope = scope; const sc = st.scope, s = db.subject.get(sc), no = s ? s.year.no : +sc || 0; view.dataset.y = no || ''; bar([['Home', '#/'], ['Most repeated']]);
  const n = sc ? 20 : 30, qs = D.top(db, sc, st.exam, n), ey = s ? s.examYears : db.examYears; if (st.exam && !ey.includes(+st.exam)) { st.exam = ''; return most(); }
  paint(`<div style="padding:8px 0 12px"><h1>Most repeated</h1><p class="muted" style="margin-top:6px">Tap a card to see its exam years.</p></div>
${solo ? '' : `<div class="chips">${[['', 'All'], ...db.years.map(y => [String(y.no), y.name])].map(([v, t]) => `<a class="chip" href="#/top/${v}" data-y="${v}"${v === sc ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</div>`}
<div class="row" style="margin:12px 0 18px">${select('subject', 'Subject', s ? sc : '', [['', 'All subjects'], ...db.subjects.filter(x => !no || x.year.no === no).map(x => [x.id, x.name])], 'go-top')}${select('exam', 'Exam year', st.exam, [['', 'All years'], ...ey.map(y => [y, y])], 'top-exam')}</div>
<div class="cards">${qs.map((q, i) => { const t = st.exam ? q.byYear[st.exam] : q.times, ys = q.subject.examYears, m = Math.max(1, ...Object.values(q.byYear)); return `<div class="card" data-y="${q.subject.year.no}" data-id="${esc(q.id)}"><div class="in"><button class="f front" data-act="flip" aria-label="Turn card ${i + 1}"><span class="top"><b class="num">${t}×</b><span class="muted">${i + 1}. ${esc(q.subject.name)}</span></span><span class="t">${esc(q.text)}</span><span class="turn">${icon('again')}Exam years</span></button>
<div class="f b"><div class="cols">${ys.map(y => { const k = q.byYear[y] || 0; return `<div>${k ? `<b>${k}</b><i style="height:${k / m * 64}px"></i>` : ''}${y}</div>`; }).join('')}</div>${q.unknownYear ? `<span class="muted" style="font-size:14px">${times(q.unknownYear)} with no year given</span>` : ''}<div class="row"><a class="btn main grow" href="#/c/${q.chapter.id}/${q.topic.id}">See all papers</a><button class="btn" data-act="flip" aria-label="Turn back">${icon('again')}</button></div></div></div></div>`; }).join('')}</div>${qs.length ? '' : '<p class="empty">No question for this choice.</p>'}`);
}

/* ---------- search ---------- */
function find() {
  const f = S.search; bar([['Home', '#/'], ['Search']]);
  paint(`<h1 style="padding:8px 0 14px">Search</h1><div class="find">${icon('find')}<input type="search" id="sq" placeholder="Word or topic, like ${{ 2: 'inflammation', 3: 'cataract' }[solo] || 'brachial'}" aria-label="Search all questions" autocomplete="off" enterkeyhint="search" value="${esc(f.q)}"><button class="ib" data-act="clearq" aria-label="Clear the search">${icon('x')}</button></div><div class="chips" id="fl" style="margin-top:10px"></div><p class="row" style="margin:12px 0;min-height:48px"><b class="grow" id="sn" aria-live="polite"></b><button class="btn" data-act="clearf" id="cf">Clear filters</button></p><div class="list wide" id="sl"></div>`);
  $('#sq').oninput = e => { f.q = e.target.value; results(); }; filters(); results();
}
function filters() {
  const f = S.search, subs = db.subjects.filter(s => !f.year || s.year.no === +f.year), s = db.subject.get(f.subject);
  $('#fl').innerHTML = (solo ? '' : select('year', 'Year', f.year, [['', 'All years'], ...db.years.map(y => [y.no, y.name])])) + select('subject', 'Subject', f.subject, [['', 'All subjects'], ...subs.map(s => [s.id, s.name])])
    + (s ? select('chapter', 'Chapter', f.chapter, [['', 'All chapters'], ...s.chapters.map(c => [c.id, `${c.no}. ${c.name}`])]) : '') + select('marks', 'Marks', f.marks, [['', 'Any marks'], ...db.marks.map(m => [m, `${m} mark${m === 1 ? '' : 's'}`]), ['none', 'Not given']]) + select('min', 'Times asked', f.min, [['', 'Any number'], ...[2, 3, 5, 7, 10, 15].map(n => [n, `${n} or more`])])
    + select('exam', 'Exam year', f.exam, [['', 'Any year'], ...(s ? s.examYears : db.examYears).map(y => [y, y])]) + select('type', 'Type', f.type, [['', 'All types'], ...Object.entries(D.TYPES)]);
}
function results() { const f = S.search, qs = D.search(db, f), words = f.q.trim().split(/\s+/).filter(Boolean); view.dataset.y = db.subject.get(f.subject)?.year.no || f.year || ''; $('#sn').textContent = plural(qs.length, 'question'); $('#cf').style.visibility = ['year', 'subject', 'chapter', 'marks', 'min', 'exam', 'type'].some(k => f[k]) ? 'visible' : 'hidden'; $('[data-act=clearq]').style.visibility = f.q ? 'visible' : 'hidden'; const el = $('#sl'); if (qs.length) list(el, qs, card({ words })); else { list(el, [], card()); el.innerHTML = '<p class="empty">Nothing found. Try one word, or clear the filters.</p>'; } }

/* ---------- saved: progress, bookmarks, backup, settings ---------- */
function saved() {
  bar([['Home', '#/'], ['Saved']]); const mine = db.questions.filter(q => store.saved.has(q.id)), done = db.questions.filter(q => store.done.has(q.id)).length;
  paint(`<h1 style="padding:8px 0 14px">Saved</h1><div class="two"><div class="gap"><section class="panel"><div class="row" style="margin-bottom:16px">${ring(db.questions, 84)}<div class="grow"><h2>${plural(done, 'question')} done</h2><p class="muted">of ${nf(db.questions.length)}</p></div></div><div class="bars">${db.subjects.map(s => { const d = s.questions.filter(q => store.done.has(q.id)).length; return `<a href="#/s/${s.id}"><span class="l"><span>${esc(s.name)}</span><span class="muted">${d} / ${s.questions.length}</span></span><span class="p" style="display:block"><i style="width:${d / s.questions.length * 100}%"></i></span></a>`; }).join('')}</div></section>
<section class="panel gap"><h2>Settings</h2><button class="set" role="switch" aria-checked="${theme() === 'light'}" data-act="theme">Light theme<span class="sw"></span></button><button class="set" role="switch" aria-checked="${lite()}" data-act="lite"${has3D === false && store.lite !== true ? ' disabled' : ''}><span>Lite mode<br><small class="muted">${has3D === false ? 'This phone cannot show 3D' : '2D charts, saves battery'}</small></span><span class="sw"></span></button></section>
<section class="panel gap"><h2>Backup</h2><p class="muted">Ticks and bookmarks stay only in this browser. ${store.kept ? 'Keep a copy before you change phone.' : '<b style="color:var(--text)">This browser does not keep them after you close it, so save a backup.</b>'}</p><div class="row"><button class="btn main" data-act="bfile">Save file</button><button class="btn" data-act="bcopy">Copy as text</button></div><label class="btn" style="cursor:pointer">Restore from file<input type="file" id="rf" accept=".json,application/json,text/plain" hidden></label><textarea id="rt" placeholder="Or paste the backup text here" aria-label="Backup text"></textarea><button class="btn" data-act="rtext">Restore from text</button></section></div>
<div><h2>Bookmarks (${nf(mine.length)})</h2><div class="list" id="bl" style="margin-top:12px"></div>${mine.length ? '' : `<div class="empty">${icon('star')}<p>Tap the star under a question to keep it here.</p></div>`}</div></div>`);
  if (mine.length) list($('#bl'), mine.sort(D.byTimes), card());
  $('#rf').onchange = async e => { const f = e.target.files[0]; if (f) bring(await f.text()); };
}
function bring(text) { try { const [d, s] = restore(text, db.question); toast(`Added ${plural(d, 'tick')} and ${plural(s, 'bookmark')}`); render(true); } catch { toast('This is not an MBBS PYQ backup. Nothing was changed.'); } }

/* ---------- credits ---------- */
function credits() {
  bar([['Home', '#/'], ['Credits']]); const books = {}; for (const [k, f] of Object.entries(pics.files)) (books[f.book] ||= []).push([k, f]); const n = Object.keys(pics.files).length, d = Object.keys(pics.drawings).length;
  paint(`<h1 style="padding:8px 0 14px">Picture credits</h1><div class="gap"><section class="panel gap"><p>${n} pictures are figures from free OpenStax textbooks (Rice University), licence <a href="https://creativecommons.org/licenses/by-nc-sa/4.0/" target="_blank" rel="noopener">CC BY-NC-SA 4.0</a>. They were made smaller and saved as WebP; nothing else was changed. Many figures name their own author, shown below.</p><p>${d} labelled diagrams were drawn for this site.</p><p>3D drawing: three.js (MIT). Fonts: Archivo and Source Serif 4 (SIL Open Font License).</p></section>
${Object.entries(books).sort((a, b) => b[1].length - a[1].length).map(([b, fs]) => `<details class="panel"><summary style="min-height:44px;cursor:pointer;font-weight:700">${esc(b)} (${fs.length})</summary><p style="padding:6px 0 12px"><a href="${esc(fs[0][1].bookUrl)}" target="_blank" rel="noopener">Free book at openstax.org</a></p><ul class="cred">${fs.map(([k, f]) => `<li>${esc(f.title)}<small>Author: OpenStax, ${esc(b)}${f.credit ? '. ' + esc(f.credit[0].toUpperCase() + f.credit.slice(1)) : ''}</small><small>Licence: CC BY-NC-SA 4.0</small><a href="${esc(f.file)}" target="_blank" rel="noopener">Original picture</a></li>`).join('')}</ul></details>`).join('')}</div>`);
}

/* ---------- full screen picture ---------- */
let z = null;
function zoom(key) {
  const p = picInfo(key), el = document.createElement('div'); el.id = 'zoom'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', p.title);
  el.innerHTML = `<button class="ib" aria-label="Close picture">${icon('x')}</button><div class="pan"><img alt="${esc(p.alt)}"></div><div class="cap"><b>${esc(p.title)}</b>${p.caption ? `<div>${esc(p.caption)}</div>` : ''}<small>${esc(p.credit)}</small></div>`; focusBack = document.activeElement; document.body.append(el); document.body.style.overflow = 'hidden';
  const pan = $('.pan', el), img = $('img', el), at = { k: 1, x: 0, y: 0 }; let fit = 1; const touches = new Map(); let base, tapT = 0;
  const put = () => { const W = pan.clientWidth, H = pan.clientHeight, w = p.w * fit * at.k, h = p.h * fit * at.k; at.x = w < W ? (W - w) / 2 : Math.min(0, Math.max(W - w, at.x)); at.y = h < H ? (H - h) / 2 : Math.min(0, Math.max(H - h, at.y)); img.style.width = p.w * fit + 'px'; img.style.height = p.h * fit + 'px'; img.style.transform = `translate(${at.x}px,${at.y}px) scale(${at.k})`; };
  const size = () => { fit = Math.min(pan.clientWidth / p.w, pan.clientHeight / p.h); put(); }, scale = (k, cx, cy) => { k = Math.min(8, Math.max(1, k)); at.x = cx - (cx - at.x) * k / at.k; at.y = cy - (cy - at.y) * k / at.k; at.k = k; put(); };
  const pt = e => { const b = pan.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; }, mid = () => { const [a, b] = [...touches.values()]; return b ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, Math.hypot(a[0] - b[0], a[1] - b[1])] : [...a, 0]; };
  pan.onpointerdown = e => { pan.setPointerCapture(e.pointerId); touches.set(e.pointerId, pt(e)); base = mid(); if (touches.size === 1) { const n = performance.now(), q = pt(e); if (n - tapT < 300) scale(at.k > 1.2 ? 1 : 2.8, ...q); tapT = n; } };
  pan.onpointermove = e => { if (!touches.has(e.pointerId)) return; touches.set(e.pointerId, pt(e)); const m = mid(); at.x += m[0] - base[0]; at.y += m[1] - base[1]; if (m[2] && base[2]) scale(at.k * m[2] / base[2], m[0], m[1]); else put(); base = m; };
  pan.onpointerup = pan.onpointercancel = e => { touches.delete(e.pointerId); if (touches.size) base = mid(); };
  pan.addEventListener('wheel', e => { e.preventDefault(); scale(at.k * Math.exp(-e.deltaY * .002), ...pt(e)); }, { passive: false });
  addEventListener('resize', size); picUrl(key).then(u => { img.src = u; size(); }); $('.ib', el).onclick = () => z?.pushed ? history.back() : closeZoom(); $('.ib', el).focus();
  z = { el, off: () => removeEventListener('resize', size), pushed: false, at }; try { history.pushState({ zoom: 1 }, ''); z.pushed = true; } catch { /* opened files without history: the close button still works */ }
}
function closeZoom() { if (!z) return false; z.off(); z.el.remove(); z = null; document.body.style.overflow = ''; focusBack?.focus?.({ preventScroll: true }); return true; }
addEventListener('popstate', closeZoom);

/* ---------- actions ---------- */
let tt; function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), 3200); }
const ACT = {
  back() { if (history.length > 1 && Object.keys(scrolls).length + (page.hash !== '#/') > 1) history.back(); else { const p = parts(), c = db.chapter.get(p[1]); go(p[0] === 'c' && c ? '#/s/' + c.subject.id : '#/'); } },
  theme() { store.theme = theme() === 'dark' ? 'light' : 'dark'; save(); setTheme(); const y = scrollY; page.stay = null; render(true); scrollTo(0, y); },
  lite() { store.lite = !lite(); save(); setTheme(); render(true); },
  flat() { S.trends.flat = !S.trends.flat; render(true); },
  zoom(b) { zoom(b.dataset.pic); },
  flip(b) { const c = b.closest('.card'); c.classList.toggle('on'); setTimeout(() => $(c.classList.contains('on') ? '.b button' : '.front', c).focus({ preventScroll: true }), 300); },
  topic(b) { const el = b.closest('.topic'), t = db.chapter.get(parts()[1]).topics.find(t => t.id === el.dataset.t), on = !open.has(t.id); on ? open.add(t.id) : open.delete(t.id); b.ariaExpanded = String(on); if (on) { el.insertAdjacentHTML('beforeend', topicBody(t)); hydrate(el); } else $('.body', el).remove(); },
  done(b) { const q = db.question.get(b.closest('.q').dataset.q), on = !store.done.has(q.id); on ? store.done.add(q.id) : store.done.delete(q.id); mark(b, on, 'Done', 'Mark done'); refreshChapter(); if (on && q.chapter.questions.every(x => store.done.has(x.id))) cheer(q.chapter); },
  save(b) { const id = b.closest('.q').dataset.q, on = !store.saved.has(id); on ? store.saved.add(id) : store.saved.delete(id); mark(b, on, 'Bookmarked', 'Bookmark'); },
  clearq() { S.search.q = ''; $('#sq').value = ''; $('#sq').focus(); results(); },
  clearf() { S.search = { q: S.search.q }; find(); },
  bfile() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([backup()], { type: 'application/json' })); a.download = `pyq-3d-backup-${new Date().toISOString().slice(0, 10)}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast('Backup file saved to Downloads'); },
  async bcopy() { const t = backup(); $('#rt').value = t; try { await navigator.clipboard.writeText(t); toast('Backup text copied'); } catch { $('#rt').select(); toast('Backup text is in the box below. Copy it from there.'); } },
  rtext() { bring($('#rt').value); },
};
function mark(b, on, yes, no) { for (const x of $$(`.q[data-q="${CSS.escape(b.closest('.q').dataset.q)}"] [data-act=${b.dataset.act}]`)) { x.ariaPressed = String(on); $('span', x).textContent = on ? yes : no; } if (!save()) toast('This browser does not keep ticks. Save a backup in Saved.'); }
document.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (b) ACT[b.dataset.act](b); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && z) z.pushed ? history.back() : closeZoom(); });
const CH = { filter(n, v) { const f = S.search; f[n] = v; if (n === 'year') f.subject = f.chapter = ''; if (n === 'subject') f.chapter = ''; filters(); results(); }, 'go-trends': (n, v) => go('#/trends/' + v), 'go-marks': (n, v) => go('#/marks/' + v), 'go-top': (n, v) => go('#/top/' + (v || (db.subject.get(S.top.scope)?.year.no ?? S.top.scope))), 'top-exam': (n, v) => { S.top.exam = v; render(true); } };
document.addEventListener('change', e => { const a = e.target.dataset.ch; if (a) CH[a](e.target.name, e.target.value); });

history.scrollRestoration = 'manual'; setTheme(); render();
globalThis.PYQ = { db, G, store, get page() { return page; }, get zoom() { return z; } };     // for the tests
requestAnimationFrame(() => setTimeout(() => $('#load').classList.add('done'), quiet() ? 0 : 450));
if (root.hasAttribute('data-online') && 'serviceWorker' in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {});
