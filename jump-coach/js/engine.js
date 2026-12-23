/* Coaching maths. Pure functions, no page access, so the same file runs in the browser and in Node tests. */
(function (root, make) {
  const api = make();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else (root.JFC = root.JFC || {}).engine = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  /* ---------- dates: plain local 'YYYY-MM-DD' strings ---------- */
  const pad = n => String(n).padStart(2, '0');
  const iso = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const toUTC = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); };
  const addDays = (s, n) => {
    const d = new Date(toUTC(s) + n * 864e5);
    return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
  };
  const diffDays = (from, to) => Math.round((toUTC(to) - toUTC(from)) / 864e5);
  const dow = s => (new Date(toUTC(s)).getUTCDay() + 6) % 7; // 0 = Monday

  /* ---------- small stats ---------- */
  const nums = a => a.filter(v => typeof v === 'number' && isFinite(v));
  const mean = a => { a = nums(a); return a.length ? a.reduce((x, y) => x + y, 0) / a.length : null; };
  const sd = a => {
    a = nums(a); if (a.length < 2) return 0;
    const m = mean(a); return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / (a.length - 1));
  };
  const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
  const round = (v, d = 0) => { const k = 10 ** d; return Math.round((v + Number.EPSILON) * k) / k; };

  /* ---------- lengths: stored in cm, shown in the athlete's units ---------- */
  const IN = 2.54;
  function len(cm, units, kind = 'jump') {
    if (cm == null || !isFinite(cm)) return '–';
    if (units === 'in') {
      const inch = cm / IN;
      if (kind === 'reach' || kind === 'dist') {
        const r = Math.round(inch), ft = Math.floor(r / 12), rest = r - ft * 12;
        return ft ? `${ft} ft ${rest} in` : `${rest} in`;
      }
      return `${round(inch, 1).toFixed(1)} in`;
    }
    return kind === 'jump' || kind === 'small' ? `${round(cm, 1).toFixed(1)} cm` : `${Math.round(cm)} cm`;
  }
  // Reads "5'11", "5 ft 11", "71 in", "180", "1.8 m". Returns cm, or null when it is not a length.
  function parseLen(text, units, kind = 'jump') {
    const s = String(text ?? '').trim().toLowerCase().replace(/[’′‘]/g, "'").replace(/[”″“]/g, '"').replace(/,/g, '.');
    if (!s) return null;
    let m;
    if ((m = s.match(/^(\d+(?:\.\d+)?)\s*(?:'|ft\.?|feet|foot)\s*(?:(\d+(?:\.\d+)?)\s*(?:"|''|in\.?|inches)?)?$/))) return (Number(m[1]) * 12 + Number(m[2] || 0)) * IN;
    if ((m = s.match(/^(\d+(?:\.\d+)?)\s*(?:"|in\.?|inch|inches)$/))) return Number(m[1]) * IN;
    if ((m = s.match(/^(\d+(?:\.\d+)?)\s*(?:cm|centimet(?:er|re)s?)$/))) return Number(m[1]);
    if ((m = s.match(/^(\d+(?:\.\d+)?)\s*(?:m|met(?:er|re)s?)$/))) return Number(m[1]) * 100;
    if ((m = s.match(/^(\d+)\s*[- ]\s*(\d+(?:\.\d+)?)$/)) && units === 'in' && Number(m[1]) < 12) return (Number(m[1]) * 12 + Number(m[2])) * IN;
    if (!/^\d+(?:\.\d+)?$/.test(s)) return null;
    const v = Number(s);
    if (units === 'in') return (kind === 'reach' || kind === 'dist') && v < 12 ? v * 12 * IN : v * IN;
    return (kind === 'reach' || kind === 'dist') && v < 4 ? v * 100 : v;
  }
  const kgText = (kg, units) => kg == null ? '–' : units === 'in' ? `${Math.round(kg * 2.20462)} lb` : `${round(kg, 1)} kg`;
  const toKg = (v, units) => units === 'in' ? v / 2.20462 : v;
  const fromKg = (kg, units) => units === 'in' ? kg * 2.20462 : kg;

  /* ---------- jump maths ---------- */
  const g = 9.81;
  const flightToCm = t => 100 * g * t * t / 8;
  const cmToFlight = cm => Math.sqrt(8 * cm / 100 / g);
  const rsi = (cm, contact) => contact > 0 ? cm / 100 / contact : null;

  /* The frame rate written inside an MP4 or MOV file, which is what phones save, or null for any other file.
     The file is a tree of boxes: 4 bytes of size, 4 of type, then the contents. Only the 'moov' box is read. */
  async function clipRate(file) {
    const part = async (from, n) => new DataView(await file.slice(from, from + n).arrayBuffer()), type = (d, i) => String.fromCharCode(...[0, 1, 2, 3].map(k => d.getUint8(i + k)));
    let moov = null;
    for (let at = 0, n = 0; at + 16 <= file.size && n < 200 && !moov; n++) {
      const h = await part(at, 16), long = h.getUint32(0) === 1, head = long ? 16 : 8, size = long ? h.getUint32(8) * 2 ** 32 + h.getUint32(12) : h.getUint32(0) || file.size - at;
      if (size < head) return null;
      if (type(h, 4) === 'moov') { if (size > 4e7) return null; moov = await part(at + head, size - head); }
      at += size;
    }
    if (!moov) return null;
    const kids = box => { const out = []; for (let i = box.from; i + 8 <= box.to;) { const size = moov.getUint32(i); if (size < 8 || i + size > box.to) break; out.push({ type: type(moov, i + 4), from: i + 8, to: i + size }); i += size; } return out; };
    const find = (box, ...path) => path.reduce((b, t) => b && kids(b).find(k => k.type === t), box);
    for (const trak of kids({ from: 0, to: moov.byteLength }).filter(k => k.type === 'trak')) {
      const mdia = find(trak, 'mdia'), kind = find(mdia, 'hdlr'), clock = find(mdia, 'mdhd'), times = find(mdia, 'minf', 'stbl', 'stts');
      if (!kind || !clock || !times || type(moov, kind.from + 8) !== 'vide') continue;
      const ticks = moov.getUint32(clock.from + (moov.getUint8(clock.from) === 1 ? 20 : 12)), rows = [];
      for (let i = times.from + 8; i + 8 <= times.to; i += 8) { const n = moov.getUint32(i), step = moov.getUint32(i + 4); if (n && step) rows.push([step, n]); }
      const half = rows.reduce((t, r) => t + r[1], 0) / 2; let seen = 0;
      if (half < 3) return null;
      for (const [step, n] of rows.sort((x, y) => x[0] - y[0])) if ((seen += n) >= half) { const rate = ticks / step; return rate >= 10 && rate <= 1000 ? rate : null; } // the usual gap, so a few uneven frames don't matter
    }
    return null;
  }

  /* Slow-motion clips reach a web page in one of two ways: still in real time, or already stretched to 30 fps.
     Nobody stays in the air for more than about 1.1 s, so a longer gap between marks means the clip is stretched. */
  function slowmo(span, fps, limit = 1.1) {
    const stretched = span > limit;
    const factor = stretched ? Math.max(1, fps / 30) : 1;
    const t = span / factor;
    return { t, factor, stretched, cm: flightToCm(t), ok: t >= 0.18 && t <= limit };
  }

  /* ---------- is a change real? ----------
     te() is the typical error of one test-day score, in percent of the score (or in units, for abs tests).
     Jump figures: Venegas-Carro 2022 (average of 3 jumps: smallest detectable change 5.1%, best jump 10.3%)
     and Pueo 2023 (video frame-rate error 0.7% at 240 fps, 1.4% at 120 fps). */
  const VIDEO_ERR = { 240: 0.7, 120: 1.4, 60: 2.8, 30: 5.6 };
  function te(test, { method = 'manual', fps = 240, n = 1 } = {}) {
    const k = Math.sqrt(clamp(n || 1, 1, 6));
    const tech = method === 'video' ? (VIDEO_ERR[fps] ?? 2.8) : method === 'wall' ? 2 : 1;
    switch (test) {
      case 'jump': return { pct: Math.hypot(3.2, tech) / k };
      case 'appr': return { pct: Math.hypot(3.8, tech) / k };
      case 'shuttle': return { pct: Math.hypot(1.8, (method === 'video' ? 0.6 : 2.2) / k) };
      case 'hop': return { pct: 3.5 };
      case 'broad': return { pct: 2.5 };
      case 'rsi': return { pct: 7 };
      case 'ankle': return { abs: 0.6 };
      case 'ear': return { abs: 0.7 }; // a cautious guess for measuring yourself with a ruler; nobody has published one
      case 'hrr': return { abs: 4 };
      default: return { pct: 4 };
    }
  }
  function compare(base, now, better = 'up') {
    if (!base || !now || base.v == null || now.v == null) return null;
    const delta = now.v - base.v, pct = base.v ? delta / base.v * 100 : 0;
    const a = base.te || { pct: 4 }, b = now.te || { pct: 4 };
    const se = a.abs != null ? Math.hypot(a.abs, b.abs) : Math.hypot(a.pct, b.pct) / 100 * Math.abs(base.v);
    const z = se ? Math.abs(delta) / se : 0;
    const good = better === 'up' ? delta > 0 : delta < 0;
    return { delta, pct, good, z, need: 1.96 * se, level: z >= 1.96 ? 'clear' : z >= 1.28 ? 'likely' : 'noise' };
  }

  /* ---------- training load: effort (0-10) x minutes ---------- */
  function loadByDay(log) {
    const out = {};
    for (const e of log) {
      const l = (Number(e.rpe) || 0) * (Number(e.mins) || 0);
      const d = out[e.date] = out[e.date] || { train: 0, play: 0, total: 0, contacts: 0 };
      d[e.kind === 'play' ? 'play' : 'train'] += l; d.total += l; d.contacts += Number(e.contacts) || 0;
    }
    return out;
  }
  const sumDays = (loads, end, n, key = 'total') => {
    let s = 0; for (let i = 0; i < n; i++) s += loads[addDays(end, -i)]?.[key] || 0; return s;
  };
  // This week against the average of the three weeks before it. Null until there is enough history to mean anything.
  function loadRatio(loads, date) {
    const dates = Object.keys(loads).sort();
    if (!dates.length || diffDays(dates[0], date) < 20) return null;
    const prior = sumDays(loads, addDays(date, -7), 21) / 3;
    if (prior < 150) return null;
    return { now: sumDays(loads, date, 7), prior, ratio: sumDays(loads, date, 7) / prior };
  }

  /* ---------- morning readiness ----------
     100 minus penalties. Every penalty is shown to the athlete, so the score can always be checked by eye.
     HRV rule: 7-day average against your own baseline minus half a standard deviation. */
  const windowVals = (days, key, end, n, skip = 0) => {
    const v = []; for (let i = skip; i < n + skip; i++) { const x = days[addDays(end, -i)]?.[key]; if (typeof x === 'number' && x > 0) v.push(x); } return v;
  };
  function hrvStatus(days, date) {
    const base = windowVals(days, 'hrv', date, 60, 7).map(Math.log);
    const last7 = windowVals(days, 'hrv', date, 7).map(Math.log);
    if (base.length < 7 || last7.length < 3) return { ready: false, have: windowVals(days, 'hrv', date, 67).length };
    const m = mean(base), s = Math.max(sd(base), 0.05), a = mean(last7);
    return { ready: true, avg: Math.exp(a), base: Math.exp(m), low: Math.exp(m - 0.5 * s), high: Math.exp(m + 0.5 * s), state: a < m - 0.5 * s ? 'low' : a > m + 0.5 * s ? 'high' : 'normal' };
  }
  function rhrStatus(days, date) {
    const base = windowVals(days, 'rhr', date, 30, 1), now = days[date]?.rhr;
    if (base.length < 7) return { ready: false, have: base.length };
    const m = mean(base), s = Math.max(sd(base), 2);
    return { ready: true, base: m, sd: s, now, z: typeof now === 'number' ? (now - m) / s : null };
  }
  const KEYS = ['sleep', 'rhr', 'hrv', 'sore', 'energy'];
  const checkedIn = d => !!d && KEYS.some(k => typeof d[k] === 'number');

  function readiness(days, date, loads = {}, sleepGoal = 8) {
    const d = days[date], parts = [];
    if (!checkedIn(d)) return { score: null, zone: null, parts };
    const add = (label, value, hit, note) => parts.push({ label, value, hit, note });
    if (typeof d.sleep === 'number') {
      const short = sleepGoal - d.sleep;
      const hit = short <= 0.5 ? 0 : short <= 1.5 ? 8 : short <= 2.5 ? 18 : 30;
      add('Sleep', `${round(d.sleep, 1)} h`, hit, hit ? `${round(short, 1)} h under your ${sleepGoal} h goal` : 'On target');
    }
    if (typeof d.sore === 'number') {
      const hit = d.sore <= 3 ? 0 : d.sore <= 5 ? 8 : d.sore <= 7 ? 18 : 30;
      add('Leg soreness', `${d.sore}/10`, hit, hit ? (d.sore > 7 ? 'Too sore to jump well' : 'Legs still recovering') : 'Fresh enough');
    }
    if (typeof d.energy === 'number') {
      const hit = d.energy <= 1 ? 18 : d.energy === 2 ? 10 : 0;
      add('Energy', ['', 'Flat', 'Low', 'OK', 'Good', 'Great'][d.energy] || '', hit, hit ? 'Low drive today' : 'Fine');
    }
    if (typeof d.rhr === 'number') {
      const r = rhrStatus(days, date);
      if (r.ready) {
        const hit = r.z >= 2 ? 18 : r.z >= 1 ? 8 : 0;
        add('Resting heart rate', `${Math.round(d.rhr)} bpm`, hit, hit ? `${Math.round(d.rhr - r.base)} above your usual ${Math.round(r.base)}` : `Usual is ${Math.round(r.base)}`);
      } else add('Resting heart rate', `${Math.round(d.rhr)} bpm`, 0, `Learning your normal: ${r.have} of 7 mornings`);
    }
    if (typeof d.hrv === 'number') {
      const h = hrvStatus(days, date);
      if (h.ready) add('HRV', `${Math.round(d.hrv)} ms`, h.state === 'low' ? 12 : 0, h.state === 'low' ? `7-day average ${Math.round(h.avg)} is under your normal range (${Math.round(h.low)}–${Math.round(h.high)})` : `7-day average ${Math.round(h.avg)}, normal range ${Math.round(h.low)}–${Math.round(h.high)}`);
      else add('HRV', `${Math.round(d.hrv)} ms`, 0, `Learning your normal: ${Math.min(h.have, 13)} of about 14 mornings`);
    }
    const lr = loadRatio(loads, addDays(date, -1));
    if (lr && lr.ratio > 1.3) add('Training load', `${Math.round((lr.ratio - 1) * 100)}% up`, lr.ratio > 1.5 ? 12 : 6, 'Last 7 days against your recent average');
    const score = clamp(100 - parts.reduce((s, p) => s + p.hit, 0), 0, 100);
    return { score, zone: score >= 80 ? 'go' : score >= 60 ? 'ease' : 'recover', parts };
  }

  /* Tendon and joint pain runs on its own rule, because a good night's sleep does not cancel a sore knee.
     Pain-monitoring model (Thomeé; Sprague 2021): up to 5/10 during activity, back to usual by next morning. */
  function painStatus(days, date, log = []) {
    const p = days[date]?.pain;
    if (typeof p !== 'number') return { level: 'ok', pain: null, flare: false };
    let flare = false;
    const last = log.filter(e => e.date === addDays(date, -1) && (e.contacts > 0 || e.kind === 'play'));
    if (last.length) {
      const before = days[addDays(date, -1)]?.pain;
      if (typeof before === 'number' && p >= before + 2) flare = true;
    }
    return { level: p > 5 ? 'stop' : p >= 3 || flare ? 'care' : 'ok', pain: p, flare, where: days[date]?.where || 'knee' };
  }

  /* ---------- test records ---------- */
  const LOWER_IS_BETTER = { shuttle: true, ear: true };
  const isSided = id => id === 'hop' || id === 'ankle';
  function score(t) { // one number per test day, plus sides where it has them
    const avg = mean(t.trials || []);
    if (isSided(t.test)) {
      const L = mean(t.left || []), R = mean(t.right || []);
      if (L == null || R == null) return { v: L ?? R, L, R, sym: null };
      return { v: (L + R) / 2, L, R, sym: Math.min(L, R) / Math.max(L, R) * 100, weak: L < R ? 'left' : 'right', gap: Math.abs(L - R) };
    }
    const list = nums(t.trials || []);
    return { v: avg, best: list.length ? (LOWER_IS_BETTER[t.test] ? Math.min(...list) : Math.max(...list)) : null, n: list.length };
  }
  function history(tests, id, since) {
    return tests.filter(t => t.test === id && (!since || t.date >= since))
      .sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.at || 0) - (b.at || 0))
      .map(t => ({ ...score(t), date: t.date, id: t.id, method: t.method, fps: t.fps, te: te(id, { method: t.method, fps: t.fps, n: (t.trials || []).length || 1 }) }))
      .filter(x => x.v != null);
  }
  // Flight time and wall touch do not give the same number, so only like is compared with like.
  function trend(tests, id, since) {
    const all = history(tests, id, since);
    if (!all.length) return null;
    const now = all[all.length - 1];
    const same = all.filter(x => (x.method || '') === (now.method || ''));
    return { all, same, base: same[0], now, change: same.length > 1 ? compare(same[0], now, LOWER_IS_BETTER[id] ? 'down' : 'up') : null, mixed: same.length !== all.length };
  }

  // 'met' when the latest average is at the goal, 'check' when it only got there on a method used for the first time.
  function goalMet(t, goal) {
    if (!t || goal == null || round(t.now.v, 1) < round(goal, 1)) return null;
    return t.mixed && t.same.length === 1 ? 'check' : 'met';
  }

  /* ---------- the weak link: which quality gets the extra work ---------- */
  function weakLink(tests, days, date, loads) {
    const last = id => { const h = history(tests, id); return h[h.length - 1]; };
    const p = painStatus(days, date);
    if (p.level !== 'ok') return { id: 'tendon', title: 'Calm the sore spot', why: `You reported ${p.pain}/10 pain. Steady holds come before more jumping.` };
    const hop = last('hop');
    if (hop?.sym != null && hop.sym < 90) return { id: 'side', side: hop.weak, title: `Bring up your ${hop.weak} leg`, why: `It hops ${Math.round(hop.sym)}% as far as the other one. Most uninjured people are above 90%.` };
    const ank = last('ankle');
    if (ank && (ank.v < 7.5 || ank.gap >= 2.5)) return { id: 'ankle', title: 'Free up your ankles', why: ank.gap >= 2.5 ? `One ankle bends ${round(ank.gap, 1)} cm less than the other.` : `You reach ${round(ank.v, 1)} cm from the wall. About 10 cm is typical.` };
    const j = last('jump'), a = last('appr');
    if (j && a && (a.v - j.v) / j.v < 0.1) return { id: 'approach', title: 'Get more from your run-up', why: `Your run-up adds ${Math.round((a.v - j.v) / j.v * 100)}%. NBA combine players gain about 20%.` };
    const r = last('rsi');
    if (r && r.v < 1.2) return { id: 'spring', title: 'Get off the floor faster', why: `Your bounce score is ${round(r.v, 2)}. More quick hops, less grinding.` };
    return null;
  }

  /* ---------- what the numbers say ---------- */
  function review({ tests = [], days = {}, log = [], date, units = 'cm', planned = null, sleepGoal = 8, start = null }) {
    const out = [], loads = loadByDay(log);
    const say = (tone, area, title, body) => out.push({ tone, area, title, body });
    const j = trend(tests, 'jump', start);
    if (j?.change) {
      const c = j.change, a = len(Math.abs(c.delta), units);
      if (c.level === 'noise') say('flat', 'jump', 'Your jump is holding steady', `${len(j.now.v, units)} now, ${len(j.base.v, units)} at the start. A change under about ${len(c.need, units)} can be day-to-day noise.`);
      else if (c.good) say('good', 'jump', `Your jump is up ${a}`, `${len(j.base.v, units)} to ${len(j.now.v, units)}. ${c.level === 'clear' ? 'That is bigger than normal day-to-day noise, so it is a real gain.' : 'That is probably real. One more test will settle it.'}`);
      else say('watch', 'jump', `Your jump is down ${a}`, `${len(j.base.v, units)} to ${len(j.now.v, units)}. Tired legs are the usual reason. Take the easy week seriously and test again when fresh.`);
    }
    const s = trend(tests, 'shuttle', start);
    if (s?.change) {
      const c = s.change;
      if (c.level === 'noise') say('flat', 'feet', 'Your shuttle time is steady', `${s.now.v.toFixed(2)} s now, ${s.base.v.toFixed(2)} s at the start. It needs to move about ${c.need.toFixed(2)} s to be sure.`);
      else say(c.good ? 'good' : 'watch', 'feet', c.good ? `Your shuttle is ${Math.abs(c.delta).toFixed(2)} s faster` : `Your shuttle is ${Math.abs(c.delta).toFixed(2)} s slower`, `${s.base.v.toFixed(2)} s to ${s.now.v.toFixed(2)} s.${c.level === 'clear' ? ' That is outside normal noise.' : ' Probably real; confirm it next test.'}`);
    }
    const w = weakLink(tests, days, date, loads);
    if (w && w.id !== 'tendon') say('watch', 'link', w.title, w.why + ' Your plan now has extra work for it.');
    const p = painStatus(days, date, log);
    if (p.level === 'stop') say('stop', 'pain', `Pain at ${p.pain}/10: no jumping today`, 'Above 5/10 is past the line used in tendon rehab. If it stays there, swells, locks or gives way, see a physio or doctor.');
    else if (p.flare) say('watch', 'pain', 'Yesterday was too much for the tendon', 'Pain should be back to usual by the next morning. It is not, so jumping drops until it settles.');
    const sl = windowVals(days, 'sleep', date, 7);
    if (sl.length >= 4) {
      const m = mean(sl), short = sl.filter(x => x < 7).length;
      if (m < sleepGoal - 0.75) say('watch', 'sleep', `Sleep is averaging ${round(m, 1)} h`, `${short} of your last ${sl.length} nights were under 7 h. When Stanford basketball players slept more, their sprints and shooting improved.`);
      else say('good', 'sleep', `Sleep is averaging ${round(m, 1)} h`, 'That is enough to train hard on. Keep the bedtime steady.');
    }
    const h = hrvStatus(days, date);
    if (h.ready && h.state === 'low') say('watch', 'hrv', 'HRV is under your normal range', `7-day average ${Math.round(h.avg)} ms, normal ${Math.round(h.low)}–${Math.round(h.high)}. Hard days get trimmed until it recovers.`);
    const rNow = windowVals(days, 'rhr', date, 14), rOld = start ? windowVals(days, 'rhr', addDays(start, 13), 28) : [];
    if (rNow.length >= 7 && rOld.length >= 7 && start && diffDays(start, date) >= 35) {
      const d = mean(rNow) - mean(rOld);
      if (d <= -2) say('good', 'rhr', `Resting heart rate is down ${Math.round(-d)} bpm`, `${Math.round(mean(rOld))} when you started, ${Math.round(mean(rNow))} over the last two weeks. That usually means better aerobic fitness.`);
      else if (d >= 4) say('watch', 'rhr', `Resting heart rate is up ${Math.round(d)} bpm`, 'That can be stress, illness, heat or too much load. Check sleep first.');
    }
    const lr = loadRatio(loads, date);
    if (lr && lr.ratio > 1.4) say('watch', 'load', `Load jumped ${Math.round((lr.ratio - 1) * 100)}% this week`, 'Add work in smaller steps. Keep next week level.');
    if (planned && planned.due >= 4) {
      const pc = Math.round(planned.done / planned.due * 100);
      if (pc < 60) say('watch', 'habit', `${planned.done} of ${planned.due} planned sessions done`, 'Two sessions every week beat four now and then. Drop a training day in your setup if life is full.');
      else if (pc >= 85) say('good', 'habit', `${planned.done} of ${planned.due} planned sessions done`, 'Consistency like this is what the gains come from.');
    }
    const rank = { stop: 0, watch: 1, good: 2, flat: 3 };
    return out.sort((a, b) => rank[a.tone] - rank[b.tone]);
  }

  /* ---------- does better sleep go with better jumps? Only says so with enough tests. ---------- */
  function sleepLink(tests, days) {
    const pts = history(tests, 'jump').map(t => ({ v: t.v, s: days[t.date]?.sleep })).filter(p => typeof p.s === 'number');
    if (pts.length < 8) return { ready: false, have: pts.length };
    const med = [...pts].sort((a, b) => a.s - b.s)[Math.floor(pts.length / 2)].s;
    const hi = pts.filter(p => p.s >= med), lo = pts.filter(p => p.s < med);
    if (lo.length < 3 || hi.length < 3) return { ready: false, have: pts.length };
    return { ready: true, med, hi: mean(hi.map(p => p.v)), lo: mean(lo.map(p => p.v)), n: pts.length };
  }

  /* ---------- importing health files ---------- */
  const HK = {
    HKQuantityTypeIdentifierRestingHeartRate: 'rhr', HKQuantityTypeIdentifierHeartRateVariabilitySDNN: 'hrv',
    HKQuantityTypeIdentifierBodyMass: 'kg', HKQuantityTypeIdentifierVO2Max: 'vo2',
    HKQuantityTypeIdentifierHeartRateRecoveryOneMinute: 'hrr', HKCategoryTypeIdentifierSleepAnalysis: 'sleep',
  };
  // '2026-03-01 23:10:05 -0500' -> local date, local hour, and an absolute time for joining intervals.
  function hkDate(s) {
    const m = /^(\d{4})-(\d\d)-(\d\d)[ T](\d\d):(\d\d)(?::(\d\d))?\s*([+-]\d\d):?(\d\d)?/.exec(s || '');
    if (!m) return null;
    const local = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
    const off = (Math.abs(+m[7]) * 60 + +(m[8] || 0)) * (m[7][0] === '-' ? -1 : 1);
    return { date: `${m[1]}-${m[2]}-${m[3]}`, hour: +m[4], local, abs: local - off * 6e4 };
  }
  /* Feed an Apple Health export.xml in pieces of any size. Overlapping sleep from a watch and a phone is joined, not added. */
  function healthReader(since = '0000-00-00') {
    const RE = /<Record\s+type="(HK[A-Za-z0-9]+)"((?:[^>"]|"[^"]*")*)>/g;
    let carry = '', records = 0; const day = {}, nights = {};
    const at = (attrs, k) => { const m = new RegExp(`\\b${k}="([^"]*)"`).exec(attrs); return m ? m[1] : ''; };
    const put = (date, k, v, w = 1) => { const d = day[date] = day[date] || {}; const c = d[k] = d[k] || { s: 0, n: 0 }; c.s += v * w; c.n += w; };
    function eat(text) {
      carry += text; RE.lastIndex = 0; let m, end = 0;
      while ((m = RE.exec(carry))) {
        end = RE.lastIndex; const kind = HK[m[1]]; if (!kind) continue;
        const a = m[2], from = hkDate(at(a, 'startDate')), to = hkDate(at(a, 'endDate')) || from; if (!from) continue;
        if (kind === 'sleep') {
          if (!/Asleep/.test(at(a, 'value'))) continue;
          // A night belongs to the morning it ends on: anything that ends after 18:00 counts toward the next day.
          const night = new Date(to.local + 6 * 36e5).toISOString().slice(0, 10);
          if (night >= since) { (nights[night] = nights[night] || []).push([from.abs, to.abs]); records++; }
          continue;
        }
        if (from.date < since) continue;
        let v = parseFloat(at(a, 'value')); if (!isFinite(v)) continue;
        if (kind === 'kg' && /lb/i.test(at(a, 'unit'))) v /= 2.20462;
        put(from.date, kind === 'hrv' ? (from.hour < 10 ? 'hrvAm' : 'hrvDay') : kind, v); records++;
      }
      // Keep only an unfinished tail, so memory stays flat on a file of several hundred MB.
      const open = carry.lastIndexOf('<Record');
      carry = open >= end ? carry.slice(open) : carry.slice(Math.max(end, carry.length - 64));
      if (carry.length > 1e6) carry = '';
    }
    function done() {
      const out = {};
      for (const [d, m] of Object.entries(day)) {
        const o = out[d] = {}; const av = k => m[k] ? m[k].s / m[k].n : null;
        if (m.rhr) o.rhr = Math.round(av('rhr'));
        if (m.hrvAm || m.hrvDay) o.hrv = Math.round(av('hrvAm') ?? av('hrvDay'));
        if (m.kg) o.kg = round(av('kg'), 1);
        if (m.vo2) o.vo2 = round(av('vo2'), 1);
        if (m.hrr) o.hrr = Math.round(av('hrr'));
      }
      for (const [d, list] of Object.entries(nights)) {
        list.sort((a, b) => a[0] - b[0]); let sum = 0, [s, e] = list[0];
        for (const [a, b] of list.slice(1)) { if (a <= e) e = Math.max(e, b); else { sum += e - s; s = a; e = b; } }
        const h = (sum + e - s) / 36e5; if (h >= 1 && h <= 16) (out[d] = out[d] || {}).sleep = round(h, 1);
      }
      return { days: out, records };
    }
    return { eat, done };
  }

  function csvRows(text) {
    const first = text.slice(0, text.indexOf('\n') + 1 || undefined);
    const sep = (first.match(/;/g) || []).length > (first.match(/,/g) || []).length ? ';' : first.includes('\t') && !first.includes(',') ? '\t' : ',';
    const rows = []; let row = [], cell = '', q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) { if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += c; }
      else if (c === '"') q = true;
      else if (c === sep) { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some(x => x.trim())) rows.push(row); row = []; }
      else cell += c;
    }
    row.push(cell); if (row.some(x => x.trim())) rows.push(row);
    return rows;
  }
  // Watch and ring exports all name things differently, so columns are matched by meaning.
  const COLS = [
    ['date', /^(date|day|calendar.?date|cycle start.*|summary.?date|timestamp|start.*)$/i],
    ['rhr', /(resting|rest).*(heart|hr|pulse)|^rhr/i],
    ['hrv', /hrv|heart.?rate.?variab|rmssd|sdnn/i],
    ['sleep', /asleep.*dur|total.?sleep|sleep.?(dur|time|hours|\(h)|hours.*sleep|^sleep$/i],
    ['kg', /^(body.?)?(weight|mass)/i],
    ['vo2', /vo2/i],
  ];
  const SKIP = /score|balance|status|baseline|contributor|goal|need|debt|consisten|performance|lowest|7.?d|range/i;
  function readCsv(text) {
    const rows = csvRows(text.replace(/^\uFEFF/, '')); if (rows.length < 2) return { days: {}, records: 0, found: [] };
    const head = rows[0].map(h => h.trim().replace(/_/g, ' ')), idx = {};
    for (const [k, re] of COLS) { const i = head.findIndex((h, n) => re.test(h) && (k === 'date' || !SKIP.test(h)) && !Object.values(idx).includes(n)); if (i >= 0) idx[k] = i; }
    if (idx.date == null) return { days: {}, records: 0, found: [] };
    const body = rows.slice(1);
    // 03/04/2026 is March in the US and April elsewhere: a first number over 12 anywhere in the file settles it.
    const dayFirst = body.some(r => { const m = /^(\d{1,2})[/.](\d{1,2})[/.]\d{4}/.exec(r[idx.date]?.trim() || ''); return m && +m[1] > 12; });
    const date = s => {
      s = (s || '').trim(); let m;
      if ((m = /^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/.exec(s))) return `${m[1]}-${pad(m[2])}-${pad(m[3])}`;
      if ((m = /^(\d{1,2})[/.](\d{1,2})[/.](\d{4})/.exec(s))) return dayFirst ? `${m[3]}-${pad(m[2])}-${pad(m[1])}` : `${m[3]}-${pad(m[1])}-${pad(m[2])}`;
      const t = /[a-z]{3}/i.test(s) && /\d{4}/.test(s) ? new Date(s) : null; return t && !isNaN(t) ? iso(t) : null;
    };
    const num = s => { const m = /-?\d+(?:[.,]\d+)?/.exec(s || ''); return m ? parseFloat(m[0].replace(',', '.')) : NaN; };
    const hms = s => { const m = /^(\d{1,2}):(\d\d)(?::\d\d)?$/.exec((s || '').trim()) || /^(\d{1,2})\s*h(?:rs?|ours?)?\s*(\d{1,2})\s*m/i.exec((s || '').trim()); return m ? +m[1] + +m[2] / 60 : NaN; };
    const out = {}; let records = 0;
    for (const r of body) {
      const d = date(r[idx.date]); if (!d) continue; const o = out[d] = out[d] || {};
      for (const k of ['rhr', 'hrv', 'sleep', 'kg', 'vo2']) {
        if (idx[k] == null) continue; const cell = r[idx[k]]; let v = k === 'sleep' && isFinite(hms(cell)) ? hms(cell) : num(cell); if (!isFinite(v) || v <= 0) continue;
        if (k === 'sleep') { v = v > 1000 ? v / 3600 : v > 24 ? v / 60 : v; if (v > 16) continue; v = round(v, 1); }
        if (k === 'kg') { if (/lb|pound/i.test(head[idx.kg])) v /= 2.20462; v = round(v, 1); }
        if (k === 'rhr' && (v < 25 || v > 130)) continue; if (k === 'hrv' && v > 400) continue;
        o[k] = k === 'rhr' || k === 'hrv' ? Math.round(v) : round(v, 1); records++;
      }
    }
    for (const d of Object.keys(out)) if (!Object.keys(out[d]).length) delete out[d];
    return { days: out, records, found: Object.keys(idx).filter(k => k !== 'date') };
  }

  return { iso, addDays, diffDays, dow, mean, sd, round, clamp, nums, len, parseLen, kgText, toKg, fromKg, IN, flightToCm, cmToFlight, rsi, slowmo, clipRate, te, compare, loadByDay, sumDays, loadRatio, hrvStatus, rhrStatus, windowVals, readiness, painStatus, checkedIn, score, history, trend, goalMet, weakLink, review, sleepLink, healthReader, readCsv, hkDate, isSided, LOWER_IS_BETTER };
});
