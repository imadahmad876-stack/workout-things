const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../coach/js/plan.js'), E = require('../coach/js/engine.js'), { EX, pick, TESTS } = require('../coach/js/library.js'), { clean, wrap } = require('../coach/js/backup.js');
const base = { start: '2026-12-22', sports: ['bball', 'afb', 'ult'], level: 'some', eq: 'db', days: [0, 2, 4], play: [5], mins: 45, block: 1, height: 183, reach: 243 };
const combos = [];
for (const level of ['new', 'some', 'adv']) for (const eq of ['none', 'db', 'gym']) for (const homeEq of ['none', 'db']) for (const days of [[1, 4], [0, 2, 4], [0, 1, 3, 5]]) for (const mins of [30, 45, 60]) combos.push({ ...base, level, eq, homeEq, days, mins });
const ROOMS = { quiet: { quiet: true }, low: { ceiling: 244 }, hips: { ceiling: 290 }, full: { ceiling: 340 } }, ids = s => s.items.map(i => i.id), LINKS = [null, { id: 'side', side: 'left' }, { id: 'ankle' }, { id: 'approach' }, { id: 'spring' }];
const wellFormed = (s, tag) => { assert.equal(new Set(s.items.map(i => i.id + (i.only || ''))).size, s.items.length, `${tag} repeats: ${ids(s)}`); for (const i of s.items) assert.ok(i.sets > 0 && (i.reps > 0 || i.secs > 0 || i.rounds > 0) && P.rx(i).length > 1, `${tag} ${JSON.stringify(i)}`); };

test('the ceiling decides which jumps are allowed', () => {
  const at = (x, best) => P.roomOf({ ...base, ...x }, best).mode;
  assert.equal(at({ ceiling: 244 }, { v: 55, method: 'video' }), 'low', 'six feet tall, a 55 cm jump and an 8 ft ceiling: the head would hit');
  assert.equal(at({ ceiling: 265 }, { v: 55, method: 'video' }), 'hips'); assert.equal(at({ ceiling: 320 }, { v: 55, method: 'video' }), 'full'); assert.equal(at({ ceiling: 320, quiet: true }, { v: 55 }), 'quiet');
  assert.equal(at({ ceiling: 250 }, { v: 55, method: 'wall' }), 'hips', 'a wall touch already counts going up on the toes'); assert.equal(at({ ceiling: 250 }, { v: 55, method: 'video' }), 'low');
  assert.equal(at({ height: 160, reach: 211, ceiling: 244 }, { v: 40, method: 'video' }), 'hips'); assert.equal(at({ ceiling: 205 }), 'quiet', 'no hops when the ceiling is just overhead');
  assert.equal(P.roomOf({ ...base }).ceiling, 244); assert.ok(P.roomOf({ ...base }).guess); assert.ok(!P.roomOf({ ...base }, { v: 50 }).guess); assert.equal(P.roomOf({ ...base, eq: 'gym' }).eq, 'none', 'a gym’s barbell is not in the living room');
  for (const height of [150, 170, 190, 205]) for (const ceiling of [230, 244, 260, 275, 300, 400]) for (const v of [25, 45, 65, 85]) for (const method of ['video', 'wall', 'manual']) { const reach = height * 1.33, m = P.roomOf({ ...base, height, reach, ceiling }, { v, method }).mode, toes = method === 'wall' ? 0 : 10;
    if (m === 'hips' || m === 'full') assert.ok(height + toes + v + 9.9 <= ceiling, `${height} ${ceiling} ${v} ${m}: head`); if (m === 'full') assert.ok(reach + toes + v + 9.9 <= ceiling, `${height} ${ceiling} ${v}: hands`); }
});

test('every living room session fits the room: 162 profiles, 4 rooms, 12 weeks', () => {
  let n = 0; for (const p0 of combos) for (const [name, x] of Object.entries(ROOMS)) { const p = { ...p0, ...x }, room = P.roomOf(p, { v: 55, method: 'video' }); assert.equal(room.mode, name);
    for (const w of P.schedule(p)) for (const s0 of w.sessions) { if (s0.type === 'T') continue; for (const link of LINKS) {
      const s = P.session(p, s0, link, room), tag = `${name}/${p.level}/${p.homeEq}/${p.days.length}d/${p.mins}m w${w.n}${s0.type} ${link && link.id}`; n++;
      for (const i of s.items) { assert.ok(P.fits(i.id, room), `${tag} has ${i.id}`); assert.equal(i.eq, p.homeEq); if (p.homeEq === 'none') assert.notEqual(EX[i.id].eq, 'db', tag); if (p.level === 'new') assert.ok(EX[i.id].impact < 3, tag); }
      if (name === 'quiet') { assert.equal(s.contacts, 0, tag); assert.ok(s.items.every(i => !EX[i.id].contacts), tag); }
      if (name === 'low') assert.ok(!ids(s).some(id => ['cmj', 'psj', 'hipjump', 'twice', 'stepj', 'loadj', 'appr', 'depth'].includes(id)), tag);
      assert.ok(s.items.length >= 3, `${tag} has too little: ${ids(s)}`); assert.ok(s.mins <= p.mins + 4, `${tag} runs ${s.mins}`); assert.ok(s.mins >= Math.min(20, p.mins - 12), `${tag} is only ${s.mins} min`); assert.ok(s.contacts <= P.CAP[p.level], `${tag} ${s.contacts}`);
      assert.equal(s.key, s0.key, 'it stands in for the planned session'); wellFormed(s, tag);
    } } }
  assert.ok(n > 15000, String(n));
});

test('jump days at home still train power, and footwork days still train feet', () => {
  for (const [name, x] of Object.entries(ROOMS)) { const p = { ...base, ...x, mins: 45 }, room = P.roomOf(p, { v: 55, method: 'video' }); for (const w of P.schedule(p)) for (const s0 of w.sessions) { const s = P.session(p, s0, null, room), got = ids(s);
    if (s0.type === 'A') { assert.ok(got.some(id => ['power', 'spring', 'approach'].includes(EX[id].group)), `${name} w${w.n}: ${got}`); assert.ok(got.includes('squat')); } if (s0.type === 'B') { assert.ok(got.filter(id => ['cut', 'rhythm', 'react'].includes(EX[id].group)).length >= 3, `${name} w${w.n}: ${got}`); } } }
});

test('bad days at home: nothing loads the place that hurts, nothing needs a field', () => {
  const never = { knee: ['mob', 'nordic', 'sidepl', 'cope', 'toes'], ankle: ['ankle', 'sidepl', 'cope', 'toes'], hip: ['mob', 'sidepl', 'cope', 'toes'], back: ['mob', 'squat', 'hinge', 'toes'], other: ['sidepl', 'cope', 'toes'] }; let n = 0;
  for (const p0 of combos.filter((_, i) => i % 4 === 0)) for (const x of Object.values(ROOMS)) { const p = { ...p0, ...x }, room = P.roomOf(p, { v: 55 }); for (const w of P.schedule(p)) for (const s0 of w.sessions) { if (s0.type === 'T') continue; for (const link of [null, { id: 'side', side: 'left' }, { id: 'approach' }]) for (const zone of ['go', 'ease', 'recover']) for (const level of ['ok', 'care', 'stop']) for (const [where, no] of Object.entries(never)) {
    const full = P.session(p, s0, link, room), a = P.adapt(full, { zone, pain: { level, pain: level === 'stop' ? 7 : 4, where } }, p), got = ids(a), tag = `${room.mode} ${s0.key} ${zone} ${level} ${where}: ${got}`; n++;
    assert.ok(got.every(id => P.fits(id, room)), tag); assert.ok(a.contacts <= full.contacts, tag); wellFormed(a, tag); assert.ok(a.items.length >= 3, tag);
    if (level !== 'ok') { assert.deepEqual(got.filter(id => no.includes(id)), [], tag); assert.ok(a.items.every(i => EX[i.id].impact < 2), tag); }
  } } }
  assert.ok(n > 10000, String(n));
});

test('posture sessions are short, take turns and leave out what hurts', () => {
  const never = { knee: ['mob', 'birddog', 'sidepl'], ankle: ['sidepl'], hip: ['mob', 'birddog', 'bow', 'sidepl', 'row'], back: ['mob', 'bow', 'cobra', 'row', 'birddog'], other: ['row', 'cobra', 'door', 'bow', 'angel', 'sidepl'] };
  for (const p of combos) for (let week = -1; week <= 14; week++) for (const n of [0, 1, 2, 3]) for (const where of [null, ...Object.keys(never)]) {
    const s = P.posture(p, { n, week, pain: where ? { level: 'care', pain: 4, where } : { level: 'ok' } }), tag = `w${week} n${n} ${where}: ${ids(s)}`; assert.equal(s.open, n % 2 === 0); assert.equal(s.key, 'posture'); assert.equal(s.contacts, 0);
    assert.ok(s.mins >= 7 && s.mins <= 15, `${tag} ${s.mins} min`); assert.ok(s.items.length >= 3, tag); wellFormed(s, tag); assert.ok(s.items.every(i => EX[i.id].impact === 0 && P.fits(i.id, { mode: 'quiet' })), tag);
    if (where) assert.deepEqual(ids(s).filter(id => never[where].includes(id)), [], tag); else assert.deepEqual(s.changes, []);
  }
  assert.equal(pick('row', 'none').name, 'Backpack row'); assert.equal(pick('row', 'db').name, 'Dumbbell row'); assert.equal(pick('row', 'none').fig.kit, 'bag');
});

test('posture sessions never tick off the plan', () => {
  const day = P.schedule(base)[0].sessions[0].date, st = P.status(base, [{ key: 'posture', kind: 'train', date: day }], [], day); assert.equal(st.planned.done, 0); assert.ok(!st.doneToday); assert.ok(st.today);
  const log = [{ key: 'posture', date: '2026-12-21' }, { key: 'posture', date: '2026-12-23' }, { key: 'b1w1A', date: '2026-12-23' }]; assert.equal(P.postureDone(log).length, 2); assert.equal(P.postureDone(log, '2026-12-22', '2026-12-28').length, 1);
});

test('a session Claude writes for the living room stays in the living room', () => {
  const room = P.roomOf({ ...base, ceiling: 244 }, { v: 55 }), c = P.checkCustom({ name: 'Home', items: [{ id: 'appr', sets: 3, reps: 3 }, { id: 'f_505', sets: 3 }, { id: 'hipjump', sets: 3, reps: 3 }, { id: 'toes', sets: 4, reps: 5 }, { id: 'c_slide', sets: 3 }, { id: 'row', sets: 3, reps: 10 }, { id: 'door', secs: 30 }] }, base, room);
  assert.deepEqual(ids(c), ['toes', 'c_slide', 'row', 'door']); assert.equal(c.room, room);
});

test('ear to wall: smaller is better, and a small change is not called real', () => {
  const t = (date, v) => ({ test: 'ear', date, trials: [v, v, v] }); assert.equal(E.trend([t('2026-12-01', 14), t('2026-12-29', 11.5)], 'ear').change.good, true); assert.equal(E.trend([t('2026-12-01', 14), t('2026-12-29', 11.5)], 'ear').change.level, 'clear');
  assert.equal(E.trend([t('2026-12-01', 14), t('2026-12-29', 13.5)], 'ear').change.level, 'noise'); assert.equal(E.trend([t('2026-12-01', 12), t('2026-12-29', 15)], 'ear').change.good, false); assert.equal(E.score({ test: 'ear', trials: [12, 11, 13] }).best, 11); assert.equal(TESTS.ear.better, 'down');
});

test('the new settings survive a backup, and odd ones do not', () => {
  const plan = { v: 1, block: 1, start: '2026-12-22', sports: ['bball'], days: [0, 2, 4], play: [], level: 'some', eq: 'none', mins: 45, height: 183, reach: 243, units: 'in', sleepGoal: 8 }, back = x => clean(wrap({ profile: { ...plan, ...x } })).profile;
  const mine = { place: 'home', homeEq: 'db', ceiling: 243.8, quiet: true, posture: false }; assert.deepEqual(back(mine), { ...plan, ...mine }); assert.equal(back({ quiet: false, posture: true }).quiet, false); assert.deepEqual(back({ place: 'moon', homeEq: 7, ceiling: 4, quiet: 'yes', posture: 0 }), plan);
});
