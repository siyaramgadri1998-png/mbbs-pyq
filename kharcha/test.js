// node kharcha/test.js
const assert = require('assert');
const L = require('./assets/logic.js');
const e = (id, date, rupees) => ({ id, date, amt: rupees * 100, cat: 'food', note: '' });

// Sunday belongs to the week that began the Monday before; weeks cross the year end
assert.deepEqual([L.periodDays('week', '2026-12-27')[0], L.periodDays('week', '2026-12-27')[6]], ['2026-12-21', '2026-12-27']);
assert.equal(L.periodDays('week', '2026-12-28')[6], '2027-01-03');
assert.equal(L.periodDays('month', '2028-02-10').length, 29);
assert.equal(L.periodDays('month', '2026-01-31', -1)[0], '2025-12-01');
assert.equal(L.periodDays('month', '2026-01-31', 1).length, 28);

// ₹700 a week, ₹300 gone by Wednesday: ₹400 over 5 days. Today's own spending does not change today's share
const wk = L.periodDays('week', '2026-12-23');
const spent = [e(1, '2026-12-21', 100), e(2, '2026-12-22', 200), e(3, '2026-12-23', 50), e(4, '2026-12-20', 999)];
assert.equal(L.dailyShare(70000, spent, wk, '2026-12-23'), 8000);
assert.equal(L.dailyShare(20000, spent, wk, '2026-12-23'), 0);
assert.equal(L.todayShare({ limits: {}, entries: spent }, '2026-12-23'), null);
assert.equal(L.todayShare({ limits: { week: 70000, month: 9000000 }, entries: spent }, '2026-12-23'), 8000);

for (const [t, want] of [['1,250.50', 125050], ['₹ ५०', 5000], ['.5', 50], ['12.', 1200], ['0', null], ['', null], ['-5', null], ['1.234', null], ['abc', null]])
  assert.equal(L.parseAmount(t), want, t);

for (const [t, want] of [['2+3×4', 14], ['200+10%', 220], ['200−10%', 180], ['200×10%', 20], ['0.1+0.2', 0.3], ['−5+8', 3], ['12+', 12], ['100÷4÷5', 5], ['5÷0', null], ['', null], ['1.2.3', null], ['5%5', null]])
  assert.equal(L.calc(t), want, t);

// Restoring twice adds nothing the second time, and bad rows are dropped
const file = JSON.stringify({ limits: { week: 5000 }, entries: [e(1, '2026-12-21', 1), e(9, '2026-02-31', 1), { ...e(8, '2026-02-01', 1), cat: 'constructor' }, { id: 7, amt: '5' }, null] });
const one = L.mergeBackup({ limits: { week: 0, month: 100 }, entries: [e(1, '2026-12-21', 100)] }, file);
assert.deepEqual([one.added, one.state.entries[0].amt, one.state.entries[1].cat, one.state.limits], [1, 10000, 'other', { week: 5000, month: 100 }]);
assert.equal(L.mergeBackup(one.state, file).added, 0);
assert.throws(() => L.mergeBackup(one.state, '{"x":1}'));
assert.throws(() => L.mergeBackup(one.state, 'hello'));
console.log('ok');
