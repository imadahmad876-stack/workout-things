// What the app takes from Intervals.icu, and what it leaves.
const test = require('node:test'), assert = require('node:assert/strict'), G = require('../app/src/garmin.js'), B = require('../coach/js/backup.js'), T = '2026-12-22';
test('daily numbers are turned into ours', () => {
  assert.deepEqual(G.read([{ id: '2026-12-21', sleepSecs: 26100, restingHR: 52, tempRestingHR: false, hrv: 61.6, weight: 78.456, tempWeight: false, steps: 9120, kcalConsumed: 2450, vo2max: 48.26 }], [], T), { '2026-12-21': { sleep: 7.3, rhr: 52, hrv: 62, kg: 78.46, steps: 9120, ate: 2450, vo2: 48.3 } });
});
test('numbers copied forward from an earlier day are left out', () => {
  assert.deepEqual(G.read([{ id: '2026-12-20', restingHR: 52, tempRestingHR: true, weight: 78, tempWeight: true, hrv: 60 }], [], T), { '2026-12-20': { hrv: 60 } });
});
test('steps and food wait until the day is over', () => {
  assert.deepEqual(G.read([{ id: T, restingHR: 50, steps: 800, kcalConsumed: 300 }], [], T), { [T]: { rhr: 50 } });
});
test('workout calories add up by local day', () => {
  assert.deepEqual(G.read([], [{ id: 'i1', start_date_local: '2026-12-21T07:00:00', calories: 310 }, { id: 'i2', start_date_local: '2026-12-21T23:50:00', calories: 95 }, { id: 'i3', start_date_local: T + 'T06:00:00', calories: 400 }, { id: 's1' }, { id: 'i4', start_date_local: '2026-12-21T09:00:00', calories: null }], T), { '2026-12-21': { kcal: 405 }, [T]: { kcal: 400 } });
});
test('nonsense is ignored', () => {
  for (const x of [null, {}, 'no', [null, 3, {}, { id: 'soon', hrv: 50 }, { id: '2027-01-01', hrv: 50 }, { id: '2026-12-01', hrv: '50', restingHR: 0, sleepSecs: 0, steps: -4, weight: 9000, kcalConsumed: 0 }]]) assert.deepEqual(G.read(x, x, T), {});
});
test('a pasted key is tidied', () => {
  assert.equal(G.tidyKey('  abc123def456\n'), 'abc123def456'); assert.equal(G.tidyKey('API_KEY: abc123def456'), 'abc123def456');
  assert.ok(G.looksRight('4x9abcdefghijk')); for (const k of ['', 'short', 'has:colon123', 'smart”quote12']) assert.ok(!G.looksRight(k), k);
});
test('the new numbers survive a backup', () => {
  const day = { sleep: 7.3, steps: 9120, kcal: 405, ate: 2450, auto: 'sleep steps kcal ate' }, b = B.clean(B.wrap({ profile: null, log: {}, tests: {}, health: { '2026-12': { days: { 21: day } } } }));
  assert.deepEqual(b.health['2026-12'].days['21'], day);
});
