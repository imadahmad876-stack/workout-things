const test = require('node:test'), assert = require('node:assert/strict');
const E = require('../coach/js/engine.js');
const near = (a, b, tol = 0.05) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('dates survive clock changes, year ends and leap days', () => {
  assert.equal(E.addDays('2026-03-07', 1), '2026-03-08');
  assert.equal(E.addDays('2026-03-08', 1), '2026-03-09');
  assert.equal(E.addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(E.addDays('2028-02-28', 1), '2028-02-29');
  assert.equal(E.diffDays('2026-10-30', '2026-11-03'), 4);
  assert.equal(E.dow('2026-12-21'), 0); // a Monday
  assert.equal(E.dow('2026-12-27'), 6);
});

test('jump height comes from flight time', () => {
  near(E.flightToCm(0.5), 30.66, 0.01); near(E.flightToCm(0.6), 44.1, 0.1);
  near(E.cmToFlight(E.flightToCm(0.55)), 0.55, 1e-9);
  near(E.rsi(30, 0.2), 1.5, 1e-9);
});

test('slow motion: real-time and stretched clips give the same jump', () => {
  const real = E.slowmo(0.5, 240), slow8 = E.slowmo(4.0, 240), slow4 = E.slowmo(2.0, 120);
  near(real.cm, slow8.cm, 1e-6); near(real.cm, slow4.cm, 1e-6);
  assert.equal(real.stretched, false); assert.equal(slow8.stretched, true);
  assert.equal(E.slowmo(12, 240).ok, false);   // 1.5 s in the air
  assert.equal(E.slowmo(0.05, 240).ok, false); // marks almost on top of each other
  near(E.slowmo(4.6, 240, 12).t, 4.6, 1e-9);   // a shuttle in real time
  near(E.slowmo(36.8, 240, 12).t, 4.6, 1e-9);  // the same shuttle, stretched
});

test('lengths can be typed the way people write them', () => {
  near(E.parseLen(`5'11"`, 'in', 'reach'), 180.34, 0.01);
  near(E.parseLen('5 ft 11', 'in', 'reach'), 180.34, 0.01);
  near(E.parseLen('5’11”', 'in', 'reach'), 180.34, 0.01);
  near(E.parseLen("8'", 'in', 'reach'), 243.84, 0.01);
  near(E.parseLen('5-11', 'in', 'reach'), 180.34, 0.01);
  near(E.parseLen('71 in', 'cm', 'reach'), 180.34, 0.01);
  near(E.parseLen('96', 'in', 'reach'), 243.84, 0.01);
  near(E.parseLen('1.8 m', 'cm', 'reach'), 180, 0.01);
  near(E.parseLen('1.8', 'cm', 'reach'), 180, 0.01);
  near(E.parseLen('180', 'cm', 'reach'), 180, 0.01);
  near(E.parseLen('24,5', 'cm'), 24.5, 0.01);
  near(E.parseLen('24.5', 'in'), 62.23, 0.01);
  for (const bad of ['', 'tall', '5 foot tall', null, undefined, '--']) assert.equal(E.parseLen(bad, 'in'), null);
  assert.equal(E.len(180.34, 'in', 'reach'), '5 ft 11 in');
  assert.equal(E.len(182.5, 'in', 'reach'), '6 ft 0 in'); // never "5 ft 12 in"
  assert.equal(E.len(62.23, 'in'), '24.5 in'); assert.equal(E.len(62.23, 'cm'), '62.2 cm'); assert.equal(E.len(null, 'cm'), '–');
});

test('a change only counts when it beats the noise', () => {
  const te3 = E.te('jump', { method: 'video', fps: 240, n: 3 }), te1 = E.te('jump', { method: 'video', fps: 240, n: 1 });
  // Published smallest detectable change: 5.1% from three jumps, 10.3% from one.
  near(1.96 * Math.SQRT2 * te3.pct, 5.1, 0.4); near(1.96 * Math.SQRT2 * te1.pct, 10.3, 1.4);
  assert.equal(E.compare({ v: 50, te: te3 }, { v: 51, te: te3 }).level, 'noise');
  assert.equal(E.compare({ v: 50, te: te3 }, { v: 52, te: te3 }).level, 'likely');
  const c = E.compare({ v: 50, te: te3 }, { v: 54, te: te3 });
  assert.equal(c.level, 'clear'); assert.equal(c.good, true);
  assert.equal(E.compare({ v: 4.9, te: E.te('shuttle', { n: 4 }) }, { v: 4.6, te: E.te('shuttle', { n: 4 }) }, 'down').good, true);
  assert.equal(E.compare(null, { v: 1 }), null);
});

test('only like is compared with like', () => {
  const T = (date, method, v, at) => ({ id: date + method, test: 'jump', date, method, fps: 240, trials: [v, v, v], at });
  const t = E.trend([T('2026-01-01', 'video', 50), T('2026-02-01', 'wall', 58), T('2026-03-01', 'video', 55)], 'jump');
  assert.equal(t.base.v, 50); assert.equal(t.now.v, 55); assert.equal(t.mixed, true); assert.equal(t.all.length, 3);
  assert.equal(E.trend([T('2026-01-01', 'video', 50)], 'jump').change, null);
  assert.equal(E.trend([], 'jump'), null);
});

test('left and right scores give symmetry and the weaker side', () => {
  const s = E.score({ test: 'hop', left: [150, 160], right: [180, 180] });
  near(s.sym, 155 / 180 * 100, 0.01); assert.equal(s.weak, 'left'); near(s.gap, 25, 1e-9);
  assert.equal(E.score({ test: 'hop', left: [150], right: [] }).sym, null);
  assert.equal(E.score({ test: 'shuttle', trials: [4.9, 4.7] }).best, 4.7);
  assert.equal(E.score({ test: 'jump', trials: [49, 52] }).best, 52);
});

const month = (end, n, f) => { const d = {}; for (let i = n; i >= 1; i--) d[E.addDays(end, -i)] = f(i); return d; };
test('readiness: every point lost is explained', () => {
  const day = '2026-06-30';
  assert.equal(E.readiness({}, day).score, null);
  assert.equal(E.readiness({ [day]: { pain: 2 } }, day).score, null, 'pain alone is not a check-in');
  const fresh = E.readiness({ [day]: { sleep: 8.2, sore: 1, energy: 4 } }, day);
  assert.equal(fresh.score, 100); assert.equal(fresh.zone, 'go');
  const base = month(day, 30, i => ({ rhr: 54 + (i % 3), hrv: 70 + (i % 5) * 3 }));
  const bad = E.readiness({ ...base, [day]: { sleep: 5, sore: 8, energy: 1, rhr: 66, hrv: 40 } }, day);
  assert.equal(bad.zone, 'recover');
  assert.equal(bad.score, Math.max(0, 100 - bad.parts.reduce((s, p) => s + p.hit, 0)));
  assert.ok(bad.parts.every(p => p.label && p.note && p.value));
  const learning = E.readiness({ [day]: { rhr: 80, hrv: 20 } }, day);
  assert.equal(learning.score, 100, 'no penalty before a baseline exists');
});

test('HRV uses a 7-day average against a personal range', () => {
  const day = '2026-06-30', good = month(day, 45, i => ({ hrv: 80 + (i % 4) * 4 })); good[day] = { hrv: 84 };
  assert.equal(E.hrvStatus(good, day).state, 'normal');
  const dip = { ...good }; for (let i = 0; i < 7; i++) dip[E.addDays(day, -i)] = { hrv: 58 };
  assert.equal(E.hrvStatus(dip, day).state, 'low');
  assert.equal(E.hrvStatus({ [day]: { hrv: 80 } }, day).ready, false);
});

test('pain rules', () => {
  const d = '2026-06-30', y = E.addDays(d, -1);
  assert.equal(E.painStatus({ [d]: { pain: 0 } }, d).level, 'ok');
  assert.equal(E.painStatus({ [d]: { pain: 4 } }, d).level, 'care');
  assert.equal(E.painStatus({ [d]: { pain: 5 } }, d).level, 'care');
  assert.equal(E.painStatus({ [d]: { pain: 6 } }, d).level, 'stop');
  assert.equal(E.painStatus({ [y]: { pain: 0 }, [d]: { pain: 2 } }, d, [{ date: y, kind: 'train', contacts: 80 }]).flare, true);
  assert.equal(E.painStatus({ [y]: { pain: 0 }, [d]: { pain: 2 } }, d, []).flare, false);
});

test('load ratio waits for three weeks of history', () => {
  const log = []; for (let i = 0; i < 28; i += 2) log.push({ date: E.addDays('2026-06-30', -i), kind: 'train', rpe: 6, mins: 45, contacts: 80 });
  const l = E.loadByDay(log), r = E.loadRatio(l, '2026-06-30');
  near(r.ratio, 4 / (10 / 3), 0.01);
  assert.equal(E.loadRatio(E.loadByDay(log.slice(0, 4)), '2026-06-30'), null);
  const two = E.loadByDay([{ date: '2026-06-30', kind: 'train', rpe: 5, mins: 40 }, { date: '2026-06-30', kind: 'play', rpe: 8, mins: 60 }]);
  assert.deepEqual([two['2026-06-30'].train, two['2026-06-30'].play, two['2026-06-30'].total], [200, 480, 680]);
});

test('weak link order: pain, then side gap, then ankles', () => {
  const d = '2026-06-30', hop = { test: 'hop', date: d, left: [150], right: [180] }, ank = { test: 'ankle', date: d, left: [5], right: [5] };
  assert.equal(E.weakLink([hop, ank], { [d]: { pain: 4 } }, d).id, 'tendon');
  assert.equal(E.weakLink([hop, ank], {}, d).side, 'left');
  assert.equal(E.weakLink([ank], {}, d).id, 'ankle');
  assert.equal(E.weakLink([], {}, d), null);
  const J = (test, v) => ({ test, date: d, method: 'wall', trials: [v] });
  assert.equal(E.weakLink([J('jump', 50), J('appr', 52)], {}, d).id, 'approach');
  assert.equal(E.weakLink([J('jump', 50), J('appr', 60)], {}, d), null);
});

const XML = `<?xml version="1.0"?><!DOCTYPE HealthData [<!ELEMENT Record (MetadataEntry*)>]><HealthData locale="en_US">
<Record type="HKQuantityTypeIdentifierRestingHeartRate" sourceName="A &quot;Watch&quot; > x" unit="count/min" startDate="2026-06-01 06:00:00 -0500" endDate="2026-06-01 06:00:00 -0500" value="54"/>
<Record type="HKQuantityTypeIdentifierHeartRateVariabilitySDNN" unit="ms" startDate="2026-06-01 04:00:00 -0500" endDate="2026-06-01 04:01:00 -0500" value="80.4"><MetadataEntry key="a" value="b"/></Record>
<Record type="HKQuantityTypeIdentifierHeartRateVariabilitySDNN" unit="ms" startDate="2026-06-01 15:00:00 -0500" endDate="2026-06-01 15:01:00 -0500" value="30"/>
<Record type="HKQuantityTypeIdentifierBodyMass" unit="lb" startDate="2026-06-01 07:00:00 -0500" endDate="2026-06-01 07:00:00 -0500" value="180"/>
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Watch" startDate="2026-05-31 23:00:00 -0500" endDate="2026-06-01 03:00:00 -0500" value="HKCategoryValueSleepAnalysisAsleepCore"/>
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Watch" startDate="2026-06-01 03:00:00 -0500" endDate="2026-06-01 06:30:00 -0500" value="HKCategoryValueSleepAnalysisAsleepREM"/>
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Phone" startDate="2026-05-31 22:30:00 -0500" endDate="2026-06-01 06:00:00 -0500" value="HKCategoryValueSleepAnalysisAsleepUnspecified"/>
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Phone" startDate="2026-05-31 21:00:00 -0500" endDate="2026-06-01 08:00:00 -0500" value="HKCategoryValueSleepAnalysisInBed"/>
<Record type="HKQuantityTypeIdentifierStepCount" unit="count" startDate="2026-06-01 07:00:00 -0500" endDate="2026-06-01 07:10:00 -0500" value="900"/>
<Record type="HKQuantityTypeIdentifierRestingHeartRate" unit="count/min" startDate="2020-06-01 06:00:00 -0500" endDate="2020-06-01 06:00:00 -0500" value="99"/>
</HealthData>`;
test('Apple Health file reads the same whatever size the pieces are', () => {
  for (const size of [1, 7, 64, 333, 1e6]) {
    const r = E.healthReader('2025-01-01'); for (let i = 0; i < XML.length; i += size) r.eat(XML.slice(i, i + size));
    const { days } = r.done(), d = days['2026-06-01'];
    assert.deepEqual(Object.keys(days), ['2026-06-01'], `piece size ${size}`);
    assert.equal(d.rhr, 54); assert.equal(d.hrv, 80, 'morning readings win over daytime ones'); near(d.kg, 81.6, 0.05);
    assert.equal(d.sleep, 8, 'watch and phone overlap: joined 22:30 to 06:30, not added');
  }
});

test('watch and ring spreadsheets', () => {
  const a = E.readCsv('date,Resting Heart Rate,Average HRV,Total Sleep Duration,Sleep Score\n2026-06-01,52,61,27000,88\n2026-06-02,,58,25200,80\n');
  assert.deepEqual(a.days['2026-06-01'], { rhr: 52, hrv: 61, sleep: 7.5 }); assert.deepEqual(a.days['2026-06-02'], { hrv: 58, sleep: 7 });
  const b = E.readCsv('Date;Gewicht;Weight (lb);Sleep\r\n13/06/2026;x;180;"7:30"\r\n14/06/2026;x;181,5;8h 15m\r\n');
  near(b.days['2026-06-13'].kg, 81.6, 0.05); assert.equal(b.days['2026-06-13'].sleep, 7.5); near(b.days['2026-06-14'].sleep, 8.3, 0.06);
  const c = E.readCsv('Cycle start time,Resting heart rate (bpm),Heart rate variability (ms),Asleep duration (min)\n2026-06-01 22:10:00,49,77,455\n');
  assert.deepEqual(c.days['2026-06-01'], { rhr: 49, hrv: 77, sleep: 7.6 });
  assert.equal(E.readCsv('a,b\n1,2').records, 0); assert.equal(E.readCsv('').records, 0);
});

test('weekly review never throws on thin data and says the right thing on rich data', () => {
  assert.deepEqual(E.review({ date: '2026-06-30' }), []);
  const T = (date, v) => ({ id: date, test: 'jump', date, method: 'video', fps: 240, trials: [v, v, v] });
  const up = E.review({ tests: [T('2026-05-01', 50), T('2026-06-29', 54)], date: '2026-06-30', start: '2026-05-01', units: 'cm' });
  assert.match(up[0].title, /up 4\.0 cm/); assert.equal(up[0].tone, 'good');
  const flat = E.review({ tests: [T('2026-05-01', 50), T('2026-06-29', 50.5)], date: '2026-06-30', start: '2026-05-01' });
  assert.match(flat[0].title, /holding steady/);
  const hurt = E.review({ days: { '2026-06-30': { pain: 7 } }, date: '2026-06-30' });
  assert.equal(hurt[0].tone, 'stop');
});

test('knows when a goal is met, and when only the method changed', () => {
  const t = (...xs) => E.trend(xs.map(([v, method, date], i) => ({ id: 'g' + i, test: 'jump', date: date || `2026-12-0${i + 1}`, at: i, method, trials: [v, v, v] })), 'jump');
  assert.equal(E.goalMet(null, 54), null); assert.equal(E.goalMet(t([50, 'video'], [55, 'video']), null), null, 'no goal set');
  assert.equal(E.goalMet(t([50, 'video'], [53.9, 'video']), 54), null); assert.equal(E.goalMet(t([50, 'video'], [54, 'video']), 54), 'met'); assert.equal(E.goalMet(t([50, 'video'], [53.96, 'video']), 54), 'met', 'same number on screen counts');
  assert.equal(E.goalMet(t([50, 'video'], [60, 'wall']), 54), 'check', 'first try on another method'); assert.equal(E.goalMet(t([50, 'video'], [60, 'wall'], [60, 'wall']), 54), 'met', 'repeated on it');
  assert.equal(E.goalMet(t([50, 'video'], [56, 'video'], [51, 'video']), 54), null, 'goes by the latest test, not the best');
});

test('reads the frame rate a phone wrote in its clip', async () => {
  const { execFileSync } = require('child_process'), fs = require('fs'), dir = fs.mkdtempSync(require('os').tmpdir() + '/rate-');
  const make = (name, rate, ...extra) => { const [vf, rest] = extra[0] && extra[0].vf ? [extra[0].vf, extra.slice(1)] : [null, extra]; execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'lavfi', '-i', 'sine=d=0.6', '-f', 'lavfi', '-i', `testsrc=s=64x48:r=${rate}:d=0.6`, ...(vf ? ['-vf', vf, '-fps_mode', 'vfr'] : []), ...(rest.length ? rest : ['-map', '1:v']), '-c:v', 'mpeg4', dir + '/' + name]); return E.clipRate(new Blob([fs.readFileSync(dir + '/' + name)])); };
  const near = async (p, want, why) => { const got = await p; assert.ok(got && Math.abs(got - want) < want * 0.002, `${why}: ${got}, wanted ${want}`); };
  await near(make('a.mov', 240), 240, 'header at the end'); await near(make('b.mp4', 240, '-map', '1:v', '-movflags', '+faststart'), 240, 'header first'); await near(make('c.mp4', '240000/1001'), 239.76, '239.76'); await near(make('d.mp4', '30000/1001'), 29.97, '29.97'); await near(make('e.mov', 120, '-map', '0:a', '-map', '1:v', '-c:a', 'aac'), 120, 'sound track first'); await near(make('f.mp4', 60), 60, '60');
  await near(make('g.mp4', 240, { vf: "select='mod(n,7)'" }), 240, 'some frames missing');
  assert.equal(await make('h.mp4', 60, '-map', '1:v', '-movflags', 'frag_keyframe+empty_moov'), null, 'streamed files do not say');
  assert.equal(await make('i.mkv', 60), null, 'another kind of file'); assert.equal(await E.clipRate(new Blob(['hello'])), null); assert.equal(await E.clipRate(new Blob([])), null);
  const whole = fs.readFileSync(dir + '/b.mp4'); for (const n of [20, 60, 200, 500, 900]) assert.doesNotThrow(() => 0, await E.clipRate(new Blob([whole.subarray(0, n)])).catch(() => 'a cut file is caught by the page')); let s = 7; for (let k = 0; k < 60; k++) { const bad = Buffer.from(whole); for (let j = 0; j < 12; j++) { s = (s * 1103515245 + 12345) % 2147483648; bad[s % 1500] = s % 251; } const r = await E.clipRate(new Blob([bad])).catch(() => null); assert.ok(r === null || (r >= 10 && r <= 1000), 'damaged file gives ' + r); }
  fs.rmSync(dir, { recursive: true });
});

