const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../coach/js/engine.js'), P = require('../coach/js/plan.js'), makeStore = require('../coach/js/store.js'), makeFakeDb = require('./fakedb.js'), sample = require('../coach/js/sample.js');
const mem = (init = {}) => ({ d: { ...init }, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); } }), wait = ms => new Promise(r => setTimeout(r, ms));
const claudeOf = (db, uid = 'u1') => ({ use: async n => n === 'db' ? db : n === 'user' ? { id: async () => uid } : null });
const plan = { v: 1, start: '2026-12-22', sports: ['bball'], days: [0, 2, 4], level: 'some', eq: 'none' };
const H = 'data/users/u1';

test('a new person: plan, check-ins, tests and sessions all reach their private records', async () => {
  const db = makeFakeDb(), s = makeStore({ engine: E, storage: mem(), claude: claudeOf(db) }); await s.connect(); await wait(30);
  assert.equal(s.get().sync, 'on'); assert.equal(s.get().profile, null); assert.equal(s.get().loaded, true); assert.deepEqual(db.log, [], 'opening the page writes nothing');
  s.saveProfile(plan); s.saveDay('2026-12-22', { sleep: 7.5, sore: 2 }); s.saveDay('2026-12-22', { rhr: 55 }); s.saveDay('2026-12-23', { sleep: 8 });
  const t = s.saveTest({ test: 'jump', date: '2026-12-22', trials: [50, 51, 52] }); s.saveLog({ kind: 'train', date: '2026-12-22', rpe: 6, mins: 40 });
  assert.equal(s.get().days['2026-12-22'].rhr, 55, 'shown at once, before it is saved'); await wait(80);
  assert.deepEqual(db.docs[`${H}/lists/health/2026-12`].days, { 22: { sleep: 7.5, sore: 2, rhr: 55 }, 23: { sleep: 8 } });
  assert.equal(db.docs[`${H}/profile`].start, '2026-12-22'); assert.equal(db.docs[`${H}/lists/tests/${t}`].trials.length, 3); assert.equal(s.get().waiting, 0);
  assert.ok(Object.keys(db.docs).every(p => p.startsWith(H + '/'))); assert.ok(!db.log.some(l => l.startsWith('OVERLAP')), 'one write at a time per record');
  s.saveDay('2026-12-22', { sleep: undefined }); await wait(40); assert.equal(s.get().days['2026-12-22'].sleep, undefined, 'a cleared value is gone'); assert.equal(s.get().days['2026-12-22'].rhr, 55);
  s.remove('tests', t); await wait(40); assert.equal(s.get().tests.length, 0); assert.equal(db.docs[`${H}/lists/tests/${t}`], undefined);
});

test('coming back on another device brings everything along', async () => {
  const db = makeFakeDb({ docs: { [`${H}/profile`]: plan, [`${H}/lists/health/2026-12`]: { days: { 20: { sleep: 7 } } }, [`${H}/lists/log/a`]: { date: '2026-12-20', rpe: 5, mins: 30 } } });
  const s = makeStore({ engine: E, storage: mem(), claude: claudeOf(db) }); assert.equal(s.get().loaded, false); await s.connect(); await wait(30);
  assert.equal(s.get().profile.level, 'some'); assert.equal(s.get().days['2026-12-20'].sleep, 7); assert.equal(s.get().log.length, 1);
});

test('a plan made before the saved one arrives never overwrites it', async () => {
  const db = makeFakeDb({ delay: 15, docs: { [`${H}/profile`]: { ...plan, start: '2026-10-01', level: 'adv' } } }), notes = [];
  const s = makeStore({ engine: E, storage: mem(), claude: claudeOf(db) }); s.onNote(n => notes.push(n)); s.saveProfile(plan); assert.equal(s.get().profile.level, 'some'); await s.connect(); await wait(120);
  assert.equal(db.docs[`${H}/profile`].level, 'adv'); assert.equal(s.get().profile.level, 'adv'); assert.equal(notes.length, 1); assert.equal(s.get().waiting, 0);
});

test('offline changes wait, survive a reload, and are saved later', async () => {
  const db = makeFakeDb({ docs: { [`${H}/profile`]: plan } }), box = mem(); let s = makeStore({ engine: E, storage: box, claude: claudeOf(db) }); await s.connect(); await wait(30);
  db.setDown(true); s.saveDay('2026-12-24', { sleep: 6 }); s.saveLog({ id: 'x1', date: '2026-12-24', rpe: 7, mins: 40 }); await wait(260); assert.ok(s.get().waiting > 0); assert.equal(s.get().sync, 'waiting'); assert.equal(s.get().days['2026-12-24'].sleep, 6);
  s = makeStore({ engine: E, storage: box, claude: claudeOf(db) }); assert.equal(s.get().days['2026-12-24'].sleep, 6, 'still there after a reload'); assert.equal(s.get().profile.level, 'some', 'opens from this device’s copy');
  db.setDown(false); await s.connect(); await wait(80); assert.equal(db.docs[`${H}/lists/health/2026-12`].days['24'].sleep, 6); assert.equal(db.docs[`${H}/lists/log/x1`].rpe, 7); assert.equal(s.get().waiting, 0);
});

test('no database: works on this device and says so', async () => {
  const box = mem(); let s = makeStore({ engine: E, storage: box, claude: undefined }); await s.connect(); assert.equal(s.get().sync, 'local'); assert.equal(s.get().loaded, true); s.saveProfile(plan); s.saveDay('2026-12-22', { sleep: 8 }); s.flushCopy();
  s = makeStore({ engine: E, storage: box, claude: { use: async () => null } }); await s.connect(); assert.equal(s.get().profile.level, 'some'); assert.equal(s.get().days['2026-12-22'].sleep, 8);
  const broken = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); } }; s = makeStore({ engine: E, storage: broken, claude: undefined }); await s.connect(); s.saveProfile(plan); assert.equal(s.get().profile.level, 'some');
});

test('someone who can only view keeps their changes on the device', async () => {
  const db = makeFakeDb({ canWrite: false }), notes = [], s = makeStore({ engine: E, storage: mem(), claude: claudeOf(db) }); s.onNote(n => notes.push(n)); await s.connect(); await wait(30); s.saveProfile(plan); await wait(60);
  assert.equal(s.get().readOnly, true); assert.equal(s.get().profile.level, 'some'); assert.equal(notes.length, 1); const calls = db.log.length; s.saveDay('2026-12-22', { sleep: 8 }); await wait(40); assert.equal(db.log.length, calls, 'stops asking');
});

test('a different person on the same device never sees the last one’s numbers', async () => {
  const box = mem(), a = makeFakeDb({ docs: { [`${H}/profile`]: plan } }); let s = makeStore({ engine: E, storage: box, claude: claudeOf(a) }); await s.connect(); await wait(30); s.saveDay('2026-12-22', { rhr: 48 }); await wait(30); s.flushCopy();
  const b = makeFakeDb({ uid: 'u2' }); s = makeStore({ engine: E, storage: box, claude: claudeOf(b, 'u2') }); await s.connect(); await wait(30); assert.equal(s.get().profile, null); assert.deepEqual(s.get().days, {}); assert.deepEqual(Object.keys(b.docs), []);
});

test('imports fill gaps, refresh earlier imports, and leave typed numbers alone', async () => {
  const db = makeFakeDb(), s = makeStore({ engine: E, storage: mem(), claude: claudeOf(db) }); await s.connect(); await wait(30); s.saveDay('2026-12-20', { rhr: 50 });
  assert.equal(s.importDays({ '2026-12-20': { rhr: 61, sleep: 7.2 }, '2026-12-21': { hrv: 70, hrr: 33 } }), 3); let d = s.get().days; assert.equal(d['2026-12-20'].rhr, 50); assert.equal(d['2026-12-20'].sleep, 7.2); assert.equal(s.get().tests[0].trials[0], 33);
  assert.equal(s.importDays({ '2026-12-20': { rhr: 61, sleep: 7.4 }, '2026-12-21': { hrv: 70, hrr: 33 } }), 1); d = s.get().days; assert.equal(d['2026-12-20'].sleep, 7.4); assert.equal(s.get().tests.length, 1); await wait(60); assert.equal(s.get().waiting, 0);
});

test('sample mode never touches real records, and erase clears everything', async () => {
  const db = makeFakeDb({ docs: { [`${H}/profile`]: plan } }), s = makeStore({ engine: E, storage: mem(), claude: claudeOf(db) }); await s.connect(); await wait(30); const before = JSON.stringify(db.docs);
  s.startSample(sample('2026-12-22')); const v = s.get(); assert.equal(v.sample, true); assert.ok(v.tests.length > 15 && v.log.length > 15 && Object.keys(v.days).length > 60);
  s.saveDay('2026-12-22', { sleep: 5 }); s.eraseAll(); assert.equal(s.get().days['2026-12-22'].sleep, 5); await wait(40); assert.equal(JSON.stringify(db.docs), before); s.stopSample(); assert.equal(s.get().profile.level, 'some'); assert.equal(s.get().tests.length, 0);
  s.saveDay('2026-12-22', { sleep: 5 }); s.saveLog({ date: '2026-12-22' }); await wait(40); s.eraseAll(); await wait(60); assert.deepEqual(db.docs, {}); assert.equal(s.get().profile, null);
});

test('sample numbers tell a believable story', () => {
  const d = sample('2026-12-22'), tests = Object.values(d.tests), t = E.trend(tests, 'jump', d.profile.start); assert.ok(t.change.good && t.change.level === 'clear', JSON.stringify(t.change)); const st = P.status(d.profile, Object.values(d.log), tests, '2026-12-22'); assert.equal(st.n, 9); assert.ok(st.planned.done / st.planned.due > 0.7);
});
