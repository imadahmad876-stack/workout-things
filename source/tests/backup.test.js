const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../coach/js/engine.js'), makeStore = require('../coach/js/store.js'), makeFakeDb = require('./fakedb.js'), sample = require('../coach/js/sample.js'), { clean, wrap } = require('../coach/js/backup.js');
const mem = (init = {}) => ({ d: { ...init }, getItem(k) { return this.d[k] ?? null; }, setItem(k, v) { this.d[k] = String(v); } }), wait = ms => new Promise(r => setTimeout(r, ms)), H = 'data/users/u1';
const claudeOf = (db, uid = 'u1') => ({ use: async n => n === 'db' ? db : n === 'user' ? { id: async () => uid } : null });
const plan = { v: 1, block: 1, start: '2026-12-22', sports: ['bball'], days: [0, 2, 4], play: [], level: 'some', eq: 'none', mins: 45, height: 183, reach: 243, units: 'in', sleepGoal: 8 };
const own = (box = mem()) => makeStore({ engine: E, storage: box, claude: undefined, alone: true });
const stripped = S => ({ profile: S.profile, log: S.log, tests: S.tests, days: S.days });

test('on its own: saved at once, nothing left waiting, and still there after closing', async () => {
  const box = mem(); let s = own(box); await s.connect(); assert.equal(s.get().sync, 'local'); assert.equal(s.get().loaded, true);
  s.saveProfile(plan); s.saveDay('2026-12-22', { sleep: 7.5, rhr: 55 }); const t = s.saveTest({ test: 'jump', date: '2026-12-22', trials: [50, 51, 52] }); s.saveLog({ kind: 'train', date: '2026-12-22', rpe: 6, mins: 40 });
  assert.equal(s.get().waiting, 0); assert.equal(JSON.parse(box.d['jfc.v1']).outbox.length, 0, 'the queue never grows');
  s = own(box); assert.equal(s.get().profile.height, 183); assert.equal(s.get().days['2026-12-22'].rhr, 55); assert.equal(s.get().tests[0].id, t); assert.equal(s.get().log.length, 1);
  s.remove('tests', t); s = own(box); assert.equal(s.get().tests.length, 0); s.eraseAll(); s = own(box); assert.equal(s.get().profile, null); assert.deepEqual(s.get().days, {}); assert.equal(s.get().log.length, 0);
});

test('on its own: a full phone is reported, and an unreadable copy is set aside instead of lost', () => {
  const said = [], full = { getItem: () => null, setItem() { throw new Error('full'); } }, s = own(full); s.onNote(t => said.push(t)); s.saveProfile(plan); assert.equal(s.get().profile.height, 183, 'still usable'); assert.equal(said.length, 1); assert.match(said[0], /could not be saved/);
  const box = mem({ 'jfc.v1': '{"base":{"profile"' }), b = own(box); assert.equal(b.get().profile, null); b.saveProfile(plan); assert.equal(box.d['jfc.v1.unread'], '{"base":{"profile"'); assert.equal(JSON.parse(box.d['jfc.v1']).base.profile.height, 183);
});

test('on its own: changes that were waiting from an earlier version are folded in', () => {
  const box = mem({ 'jfc.v1': JSON.stringify({ uid: null, base: {}, outbox: [{ path: 'profile', op: 'set', data: plan }, { path: 'health/2026-12', op: 'merge', data: { days: { 22: { sleep: 8 } } } }] }) }), s = own(box);
  assert.equal(s.get().days['2026-12-22'].sleep, 8); assert.equal(s.get().waiting, 0);
});

test('twelve weeks of records come back exactly from a backup', async () => {
  const a = own(), smp = sample('2026-12-22', 'in'); a.saveProfile(smp.profile); for (const [id, v] of Object.entries(smp.log)) a.saveLog({ id, ...v }); for (const [id, v] of Object.entries(smp.tests)) a.saveTest({ id, ...v });
  const days = {}; for (const [m, doc] of Object.entries(smp.health)) for (const [d, v] of Object.entries(doc.days)) a.saveDay(`${m}-${d}`, v);
  const file = wrap(a.backup()), b = clean(file), c = own(); assert.equal(b.count.log, Object.keys(smp.log).length); assert.equal(b.count.tests, Object.keys(smp.tests).length); assert.ok(b.count.days > 60);
  const n = c.restore(b); assert.equal(n, b.count.log + b.count.tests + b.count.days); assert.deepEqual(stripped(c.get()), stripped(a.get()));
  assert.equal(c.restore(b), 0, 'restoring twice adds nothing'); assert.deepEqual(stripped(c.get()), stripped(a.get()));
});

test('restoring adds to what is here and never overwrites it', () => {
  const a = own(); a.saveProfile({ ...plan, height: 190 }); a.saveDay('2026-12-20', { sleep: 6, rhr: 50 }); a.saveDay('2026-12-21', { sleep: 7 }); a.saveLog({ id: 'x', kind: 'train', date: '2026-12-20', rpe: 5, mins: 30, title: 'Old' }); a.importDays({ '2026-12-19': { rhr: 58, sleep: 7 } });
  const file = clean(wrap(a.backup())), b = own(); b.saveProfile(plan); b.saveDay('2026-12-20', { sleep: 9 }); b.saveLog({ id: 'x', kind: 'train', date: '2026-12-20', rpe: 8, mins: 60, title: 'Mine' }); b.saveLog({ id: 'y', kind: 'train', date: '2026-12-21', rpe: 4, mins: 20, title: 'New' });
  assert.equal(b.restore(file), 3); const S = b.get(); assert.equal(S.days['2026-12-20'].sleep, 9, 'typed here, so it stays'); assert.equal(S.days['2026-12-20'].rhr, 50, 'the gap is filled'); assert.equal(S.days['2026-12-21'].sleep, 7); assert.equal(S.log.find(e => e.id === 'x').title, 'Mine'); assert.equal(S.log.length, 2); assert.equal(S.profile.height, 190, 'the plan comes from the backup');
  b.importDays({ '2026-12-19': { rhr: 57, sleep: 7 }, '2026-12-20': { rhr: 44 } }); assert.equal(b.get().days['2026-12-19'].rhr, 57, 'still known as imported'); assert.equal(b.get().days['2026-12-20'].rhr, 50, 'still known as typed');
});

test('a backup from Claude lands in the app, and one from the app lands in Claude', async () => {
  const db = makeFakeDb(), page = makeStore({ engine: E, storage: mem(), claude: claudeOf(db) }); await page.connect(); await wait(30); page.saveProfile(plan); page.saveDay('2026-12-22', { sleep: 7.5 }); page.saveTest({ id: 't1', test: 'jump', date: '2026-12-22', trials: [50, 51, 52] }); await wait(80);
  const app = own(); app.restore(clean(wrap(page.backup()))); assert.deepEqual(stripped(app.get()), stripped(page.get()));
  for (let i = 0; i < 40; i++) app.saveLog({ id: 'l' + i, kind: 'train', date: E.addDays('2026-11-01', i), rpe: 5, mins: 30, title: 'S' }); page.restore(clean(wrap(app.backup()))); await wait(700);
  assert.equal(page.get().waiting, 0); assert.equal(Object.keys(db.docs).filter(k => k.startsWith(`${H}/lists/log/`)).length, 40); assert.ok(!db.log.some(l => l.startsWith('OVERLAP')));
});

test('a backup made while changes are still waiting to be saved includes them', async () => {
  const db = makeFakeDb(), s = makeStore({ engine: E, storage: mem(), claude: claudeOf(db) }); await s.connect(); await wait(30); s.saveProfile(plan); await wait(40); db.setDown(true); s.saveDay('2026-12-23', { sleep: 5 }); await wait(30); assert.ok(s.get().waiting > 0); assert.equal(s.backup().health['2026-12'].days['23'].sleep, 5); db.setDown(false); await s.connect(); await wait(60);
});

test('files that are not a backup are turned away', () => {
  for (const bad of ['', 'hello', '[]', 'null', '{}', '{"app":"other","v":1}', '42']) assert.throws(() => clean(bad), /not-ours/, bad); assert.throws(() => clean('{"app":"jump-coach","v":2}'), /newer/); assert.throws(() => clean('{"app":"jump-coach","v":1}'), /empty/); assert.throws(() => clean('{"app":"jump-coach","v":1,"profile":{"start":"x"},"log":{"a":{"date":"nope"}}}'), /empty/);
});

test('damaged or edited backups cannot put anything odd into the records', () => {
  const b = clean(JSON.stringify({ app: 'jump-coach', v: 1, saved: 'rubbish', profile: { ...plan, sports: ['bball', 'chess', '__proto__'], days: [0, 0, 9, 'x', 3], level: '<b>', height: 183, goal: 1e9, extra: { a: 1 } },
    log: { ok: { kind: 'train', date: '2026-12-01', rpe: 5, mins: 30, title: '<img src=x onerror=alert(1)>', note: 'n'.repeat(5000), items: [{ id: 'cmj', sets: 3, reps: 5 }, { id: 'nope' }, null], evil: 1 }, 'bad/id': { kind: 'train', date: '2026-12-01', rpe: 5, mins: 30 }, __proto__x: 5, late: { date: '2026-02-31', rpe: 5, mins: 30 }, nan: { date: '2026-12-01', rpe: 'x', mins: 30 } },
    tests: { t: { test: 'jump', date: '2026-12-01', trials: [50, 'x', -4, 1e9] }, u: { test: 'jump', date: '2026-12-01', trials: [] }, w: { test: 'constructor', date: '2026-12-01', trials: [1] }, h: { test: 'hop', date: '2026-12-01', left: [150], right: [155] }, half: { test: 'hop', date: '2026-12-01', left: [150] } },
    health: { '2026-12': { days: { '01': { sleep: 7, rhr: 9999, where: 'moon', auto: 'sleep rhr zzz' }, 99: { sleep: 7 }, '02': { sleep: 'x' } } }, '2026-13': { days: { '01': { sleep: 7 } } }, junk: 4 } }));
  assert.deepEqual(b.profile.sports, ['bball']); assert.deepEqual(b.profile.days, [0, 3]); assert.equal(b.profile.level, 'some'); assert.equal(b.profile.goal, undefined); assert.equal(b.profile.extra, undefined); assert.equal(b.saved, null);
  assert.deepEqual(Object.keys(b.log), ['ok']); assert.equal(b.log.ok.evil, undefined); assert.ok(b.log.ok.note.length <= 600); assert.deepEqual(b.log.ok.items.map(i => i.id), ['cmj']);
  assert.deepEqual(Object.keys(b.tests).sort(), ['h', 't']); assert.deepEqual(b.tests.t.trials, [50]); assert.deepEqual(b.health, { '2026-12': { days: { '01': { sleep: 7, auto: 'sleep' } } } });
  const s = own(); s.restore(b); assert.equal(s.get().log.length, 1); assert.equal({}.evil, undefined);
});
