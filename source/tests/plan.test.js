const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../coach/js/plan.js'), E = require('../coach/js/engine.js'), { EX, pick, TESTS, CALLS, SPORTS } = require('../coach/js/library.js');
const base = { start: '2026-12-22', sports: ['bball', 'afb', 'ult'], level: 'some', eq: 'db', days: [0, 2, 4], play: [5], mins: 45, block: 1 };
const combos = [];
for (const level of ['new', 'some', 'adv']) for (const eq of ['none', 'db', 'gym']) for (const days of [[1, 4], [0, 2, 4], [0, 1, 3, 5]]) for (const mins of [30, 45, 60]) for (const sports of [['bball'], ['soc', 'ult'], ['bball', 'afb', 'ult'], ['bball', 'afb', 'soc', 'ult']]) combos.push({ ...base, level, eq, days, mins, sports });

test('every plan is safe and doable: 324 profiles, 12 weeks each', () => {
  let n = 0, worst = 0;
  for (const p of combos) for (const w of P.schedule(p)) {
    assert.equal(w.sessions.length, p.days.length);
    for (const s0 of w.sessions) for (const link of [null, { id: 'side', side: 'left' }, { id: 'ankle' }, { id: 'approach' }, { id: 'spring' }]) {
      const s = P.session(p, s0, link), tag = `${p.level}/${p.eq}/${p.days.length}d/${p.mins}m/${p.sports.length}s w${w.n}${s0.type} ${link && link.id}`; n++;
      if (s.type === 'T') { assert.ok(w.n % 4 === 0); continue; }
      assert.ok(s.items.length >= 3, tag + ' has too little in it');
      assert.ok(s.mins <= p.mins + 4, `${tag} runs ${s.mins} min`); worst = Math.max(worst, s.mins - p.mins);
      assert.ok(s.contacts <= P.CAP[p.level], `${tag} has ${s.contacts} contacts`);
      for (const i of s.items) {
        assert.ok(EX[i.id], i.id); assert.ok(i.sets >= 1 && i.sets <= 6, tag); assert.ok(i.reps || i.secs || i.rounds, tag); assert.ok(P.rx(i).length > 2);
        if (p.level === 'new') assert.ok(!['depth', 'bound'].includes(i.id), tag + ' gives a beginner ' + i.id);
        if (p.eq === 'none') assert.notEqual(EX[i.id].eq, 'db', tag);
      }
      assert.equal(new Set(s.items.map(i => i.id + (i.only || ''))).size, s.items.length, tag + ' repeats a drill');
    }
  }
  assert.ok(n > 15000);
});

test('hard days are spread out and kept away from game day', () => {
  const gap = (days, seq) => { const a = days[seq.indexOf('A')], c = days[seq.indexOf('C')]; return Math.min((a - c + 7) % 7, (c - a + 7) % 7); };
  assert.ok(gap([0, 2, 4], P.order([0, 2, 4], [])) >= 2);
  assert.ok(gap([0, 1, 3, 5], P.order([0, 1, 3, 5], [])) >= 2);
  const seq = P.order([0, 2, 4], [5]); assert.equal(seq[2], 'B', 'footwork, not heavy jumping, the day before a Saturday game');
});

test('easy weeks are easier and tests land in weeks 4, 8 and 12', () => {
  const weeks = P.schedule(base), sum = w => weeks[w - 1].sessions.reduce((s, x) => s + P.session(base, x, null).items.reduce((a, i) => a + i.sets, 0), 0);
  assert.ok(sum(4) < sum(3) * 0.75); assert.ok(sum(8) < sum(7) * 0.75); assert.ok(sum(12) < sum(11) * 0.75);
  assert.deepEqual(weeks.filter(w => w.sessions.some(s => s.type === 'T')).map(w => w.n), [4, 8, 12]);
  assert.equal(weeks[0].start, '2026-12-22'); assert.equal(weeks[11].end, '2027-03-15');
});

test('enough sessions and contacts to match what the research found effective', () => {
  const weeks = P.schedule(base), all = weeks.flatMap(w => w.sessions); assert.ok(all.length > 20 && weeks.length > 10);
  const jumpDays = weeks.filter(w => !w.easy && !w.taper).flatMap(w => w.sessions).filter(s => s.type === 'A' || s.type === 'C').map(s => P.session(base, s, null).contacts);
  assert.ok(jumpDays.every(c => c >= 45), 'jump days: ' + jumpDays); assert.ok(E.mean(jumpDays) > 55, 'average ' + E.mean(jumpDays));
});

test('all three sports show up every week', () => {
  for (const w of P.schedule(base)) {
    if (w.test) continue; const seen = new Set(w.sessions.flatMap(s => P.session({ ...base, mins: 60 }, s, null).items).map(i => EX[i.id].sport).filter(Boolean));
    assert.ok(seen.size >= 3, `week ${w.n}: ${[...seen]}`);
  }
});

test('bad day rules', () => {
  const wk9 = P.schedule({ ...base, level: 'adv' })[8], sA = P.session({ ...base, level: 'adv' }, wk9.sessions.find(s => s.type === 'A'), null), ids = s => s.items.map(i => i.id);
  assert.ok(ids(sA).includes('depth'));
  const full = P.adapt(sA, { zone: 'go' }, base); assert.deepEqual(ids(full), ids(sA)); assert.deepEqual(full.changes, []);
  const ease = P.adapt(sA, { zone: 'ease' }, base); assert.ok(!ids(ease).includes('depth')); assert.ok(ease.contacts < sA.contacts); assert.ok(ease.changes.length);
  const rec = P.adapt(sA, { zone: 'recover' }, base); assert.equal(rec.contacts, 0); assert.ok(rec.recovery); assert.ok(rec.mins <= 25);
  const care = P.adapt(sA, { zone: 'go', pain: { level: 'care', pain: 4, where: 'knee' } }, base);
  assert.ok(care.items.every(i => EX[i.id].impact < 2)); assert.equal(care.items[0].id, 'iso'); assert.ok(care.contacts <= sA.contacts / 2);
  const stop = P.adapt(sA, { zone: 'go', pain: { level: 'stop', pain: 7, where: 'knee' } }, base); assert.equal(stop.contacts, 0); assert.ok(!stop.items.some(i => EX[i.id].lift));
  const back = P.adapt(sA, { zone: 'go', pain: { level: 'care', pain: 4, where: 'back' } }, base); assert.ok(!ids(back).includes('squat') && !ids(back).includes('hinge'));
  for (const p of combos.filter((_, i) => i % 7 === 0)) for (const w of P.schedule(p)) for (const s of w.sessions) for (const zone of ['ease', 'recover', 'go']) for (const level of ['ok', 'care', 'stop']) for (const where of ['knee', 'ankle', 'hip', 'back', 'other']) {
    const full = P.session(p, s, null), a = P.adapt(full, { zone, pain: { level, pain: 4, where } }, p); if (s.type === 'T') continue;
    assert.ok(a.items.length >= 2, `${s.key} ${zone} ${level} ${where} leaves nothing to do`); assert.ok(a.contacts <= full.contacts || !full.contacts, 'a bad day never adds jumps');
    assert.equal(new Set(a.items.map(i => i.id + (i.only || ''))).size, a.items.length, `${s.key} ${zone} ${level} ${where} repeats ` + ids(a));
  }
});

test('nothing loads the place that hurts', () => {
  const never = { knee: ['mob', 'nordic', 'sidepl', 'cope'], ankle: ['ankle', 'sidepl', 'cope'], hip: ['mob', 'sidepl', 'cope'], back: ['mob', 'squat', 'hinge'], other: ['sidepl', 'cope'] }; let n = 0;
  for (const p of combos.filter((_, i) => i % 5 === 0)) for (const w of P.schedule(p)) for (const s of w.sessions) { if (s.type === 'T') continue; for (const link of [null, { id: 'ankle' }, { id: 'side', side: 'left' }]) for (const zone of ['go', 'ease', 'recover']) for (const level of ['care', 'stop']) for (const [where, no] of Object.entries(never)) {
    const a = P.adapt(P.session(p, s, link), { zone, pain: { level, pain: level === 'stop' ? 7 : 4, where } }, p), got = a.items.map(i => i.id); n++;
    assert.deepEqual(got.filter(id => no.includes(id)), [], `${s.key} ${zone} ${level} ${where}: ${got}`); assert.ok(a.items.every(i => EX[i.id].impact < 2), `${got}`); assert.ok(a.items.length >= 3, `${s.key} ${zone} ${level} ${where} is nearly empty: ${got}`);
    assert.ok(a.items.every(i => i.sets > 0 && (i.secs > 0 || i.reps > 0 || i.rounds)), JSON.stringify(a.items)); assert.equal(new Set(a.items.map(i => i.id + (i.only || ''))).size, got.length, 'no repeats: ' + got); if (level === 'care' && zone !== 'recover') assert.equal(a.sore, where); if (a.recovery) assert.equal(a.contacts, 0);
  } }
  assert.ok(n > 2000, String(n));
  assert.ok(P.adapt(P.session(combos[0], P.schedule(combos[0])[0].sessions[0], null), { zone: 'recover' }, combos[0]).items.some(i => i.id === 'mob'), 'a plain recovery day keeps the hip opener');
});

test('knows what is done, missed and next', () => {
  const s = P.status(base, [], [], '2026-12-22'); assert.equal(s.n, 1); assert.ok(!s.over && !s.before);
  const first = s.weeks[0].sessions[0], later = P.status(base, [{ key: first.key, date: first.date }], [], '2026-12-28');
  assert.equal(later.weeks[0].sessions[0].done, true); assert.equal(later.planned.done, 1); assert.ok(later.weeks[0].sessions[1].missed); assert.ok(later.catchUp);
  assert.equal(P.status(base, [], [], '2027-03-16').over, true); assert.equal(P.status({ ...base, start: '2027-01-04' }, [], [], '2026-12-30').before, true);
  const w4 = s.weeks[3], t = (id, d) => ({ test: id, date: d }); const d = w4.sessions[2].date;
  assert.equal(P.status(base, [], [t('jump', d), t('shuttle', d)], d).weeks[3].sessions[2].done, true); assert.equal(P.status(base, [], [t('jump', d)], d).weeks[3].sessions[2].done, false);
});

test('a session written by Claude is checked before use', () => {
  assert.equal(P.checkCustom(null, base), null); assert.equal(P.checkCustom({ items: [{ id: 'made_up' }] }, base), null); assert.equal(P.checkCustom({ items: 'x' }, base), null);
  const c = P.checkCustom({ name: 'N'.repeat(200), items: [{ id: 'cmj', sets: 99, reps: 500 }, { id: 'cmj' }, { id: 'depth', sets: 3, reps: 5 }, { id: 'loadj', sets: 3, reps: 3 }, { id: 'b_close', sets: '4' }, { id: 'iso', secs: 9999 }] }, { ...base, level: 'new', eq: 'none' });
  assert.deepEqual(c.items.map(i => i.id), ['cmj', 'b_close', 'iso']); assert.ok(c.items[0].sets <= 5 && c.items[0].reps <= 15); assert.ok(c.items[2].secs <= 60); assert.ok(c.name.length <= 60); assert.ok(c.contacts <= 100);
});

test('library is complete', () => {
  for (const e of Object.values(EX)) { if (e.id === 'warm') continue; for (const k of ['name', 'how', 'miss', 'why', 'group']) assert.ok(e[k], `${e.id} has no ${k}`); assert.equal(e.cues.length, 3, e.id); assert.ok(e.fig || e.field || e.feet, e.id + ' has no picture'); if (e.sport) assert.ok(SPORTS[e.sport]); }
  for (const t of Object.values(TESTS)) { assert.ok(EX[t.pic], t.name); assert.equal(t.how.length, 3); }
  for (const s of Object.keys(SPORTS)) assert.equal(CALLS[s].length, 5);
  assert.equal(pick('squat', 'gym').name, 'Barbell squat'); assert.equal(pick('hinge', 'none').sided, true); assert.ok(!pick('hinge', 'gym').sided); assert.equal(pick('nope'), null);
});
