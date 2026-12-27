// Money is whole paise. Dates are local "YYYY-MM-DD" strings, so they sort and compare as text.
const CATS = {
  food: ['🍛', 'खाना'], grocery: ['🛒', 'राशन'], travel: ['🛵', 'आना-जाना'], study: ['📚', 'पढ़ाई'],
  rent: ['🏠', 'किराया-बिल'], phone: ['📱', 'रिचार्ज'], shopping: ['👕', 'शॉपिंग'], health: ['💊', 'दवा'],
  fun: ['🎬', 'मस्ती'], other: ['📦', 'बाकी'],
};

const toDate = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const toKey = d => [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-');
const addDays = (k, n) => { const d = toDate(k); d.setDate(d.getDate() + n); return toKey(d); };

// The week (Monday first) or month holding day k, as a list of its days. shift moves by whole periods.
function periodDays(kind, k, shift = 0) {
  if (kind === 'week') {
    const start = addDays(k, -((toDate(k).getDay() + 6) % 7) + shift * 7);
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }
  const d = toDate(k), y = d.getFullYear(), m = d.getMonth() + shift;
  const len = new Date(y, m + 1, 0).getDate();
  return Array.from({ length: len }, (_, i) => toKey(new Date(y, m, i + 1)));
}

const inDays = (entries, days) => entries.filter(e => e.date >= days[0] && e.date <= days[days.length - 1]);
const sum = entries => entries.reduce((t, e) => t + e.amt, 0);

// What is left of a limit on the morning of `today`, split evenly over today and the days after it.
function dailyShare(limit, entries, days, today) {
  const before = sum(inDays(entries, days).filter(e => e.date < today));
  const daysLeft = days.length - days.indexOf(today);
  return Math.max(0, Math.floor((limit - before) / daysLeft / 100) * 100);
}

// Today's share under the tighter of the limits that are set, or null when none is.
function todayShare(state, today) {
  const shares = ['week', 'month'].filter(k => state.limits[k])
    .map(k => dailyShare(state.limits[k], state.entries, periodDays(k, today), today));
  return shares.length ? Math.min(...shares) : null;
}

function parseAmount(text) {
  const s = String(text).replace(/[०-९]/g, c => c.charCodeAt(0) - 0x966).replace(/[₹,\s]/g, '');
  if (!/^(\d{1,9}\.?\d{0,2}|\.\d{1,2})$/.test(s)) return null;
  return Math.round(parseFloat(s) * 100) || null;
}

// "200+10%" is 220, as on a phone calculator. Returns null when the sum is not valid.
function calc(expr) {
  const s = expr.replace(/[+−×÷]+$/, '');
  const t = s.match(/\d+\.?\d*|\.\d+|[+−×÷%]/g) || [];
  if (t.join('') !== s) return null;
  let i = 0, total = 0, op = '+';
  if (t[0] === '−') { op = '−'; i = 1; }
  const number = () => {
    const v = parseFloat(t[i++]);
    const pct = t[i] === '%';
    if (pct) i++;
    return { v: pct ? v / 100 : v, pct };
  };
  for (let first = true; ; first = false) {
    let { v: term, pct } = number();
    while (t[i] === '×' || t[i] === '÷') {
      const times = t[i++] === '×', n = number().v;
      term = times ? term * n : term / n;
      pct = false;
    }
    if (pct && !first) term *= total;
    total += op === '+' ? term : -term;
    if (i >= t.length) break;
    op = t[i++];
    if (op !== '+' && op !== '−') return null;
  }
  return Number.isFinite(total) ? parseFloat(total.toPrecision(12)) : null;
}

// Adds a backup's entries to the state without removing any. Throws when the file is not a backup.
function mergeBackup(state, text) {
  const b = JSON.parse(text);
  if (!b || !Array.isArray(b.entries)) throw new Error('not a backup');
  const amount = n => Number.isSafeInteger(n) && n > 0;
  const seen = new Set(state.entries.map(e => e.id));
  const added = [];
  for (const e of b.entries) {
    if (!e || !Number.isSafeInteger(e.id) || seen.has(e.id) || !amount(e.amt)) continue;
    if (!/^\d{4}-\d\d-\d\d$/.test(e.date) || toKey(toDate(e.date)) !== e.date) continue;
    seen.add(e.id);
    added.push({ id: e.id, date: e.date, amt: e.amt, cat: Object.keys(CATS).includes(e.cat) ? e.cat : 'other', note: String(e.note || '').slice(0, 80) });
  }
  const limit = k => state.limits[k] || (b.limits && amount(b.limits[k]) ? b.limits[k] : 0);
  return { added: added.length, state: { limits: { week: limit('week'), month: limit('month') }, entries: [...state.entries, ...added] } };
}

if (typeof module !== 'undefined') module.exports = { toKey, periodDays, dailyShare, todayShare, parseAmount, calc, mergeBackup };
