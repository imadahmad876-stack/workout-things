/* Made-up numbers for looking around. They live in memory only, are labelled on screen, and never reach the database. */
(function (root, make) {
  const node = typeof module !== 'undefined' && module.exports;
  const api = node ? make(require('./engine.js'), require('./plan.js')) : make(root.JFC.engine, root.JFC.plan);
  if (node) module.exports = api; else root.JFC.sample = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (E, P) {
  'use strict';
  return function sample(today, units = 'in') {
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, wob = s => (rnd() + rnd() + rnd() - 1.5) * s;
    const start = E.addDays(today, -58), d0 = E.dow(today), days = [d0, (d0 + 2) % 7, (d0 + 4) % 7].sort((a, b) => a - b), gameDay = (d0 + 5) % 7, r1 = v => Math.round(v * 10) / 10;
    const profile = { v: 1, block: 1, start, sports: ['bball', 'afb', 'ult'], height: units === 'in' ? 180.34 : 180, reach: units === 'in' ? 236.22 : 236, units, level: 'some', eq: 'db', days, play: [gameDay], mins: 45, sleepGoal: 8, base: 55, goal: units === 'in' ? 60.96 : 60 };
    const log = {}, tests = {}, months = {}; let n = 0; const id = () => 's' + (++n);
    for (let i = 0; i <= 78; i++) {
      const date = E.addDays(today, i - 78), k = Math.max(0, i - 20) / 58, bad = i > 60 && i < 65, m = months[date.slice(0, 7)] = months[date.slice(0, 7)] || { days: {} };
      if (i < 78) { const sleep = r1(7.3 + k * 0.5 + wob(1.1) - (bad ? 1.4 : 0)); m.days[date.slice(8)] = { sleep, rhr: Math.round(58 - k * 4 + wob(3) + (bad ? 5 : 0)), hrv: Math.round(62 + k * 9 + wob(16) - (bad ? 16 : 0)), sore: Math.max(0, Math.round(2.5 + wob(3) + (bad ? 3 : 0))), energy: Math.min(5, Math.max(1, Math.round(3.6 + wob(1.6) - (bad ? 1 : 0)))), pain: rnd() > 0.85 ? 2 : 0, where: 'knee', ...(i % 7 === 0 ? { kg: r1(78.4 + k * 0.9 + wob(0.6)) } : {}), steps: 6200 + (i * 37 % 11) * 520, ...(i % 2 ? { kcal: 310 + (i * 13 % 7) * 45 } : {}) }; }
    }
    const jump = (date, v, test = 'jump', method = 'video') => { tests[id()] = { test, date, method, fps: 240, trials: [r1(v + wob(1.8)), r1(v + wob(1.8)), r1(v + wob(1.8))], at: n }; };
    const full = (date, k) => {
      jump(date, 55 + 4.6 * k); jump(date, 64.5 + 6.2 * k, 'appr', 'wall');
      tests[id()] = { test: 'shuttle', date, method: 'watch', trials: [4.98, 5.02, 5.04, 4.96].map(v => Math.round((v - 0.2 * k + wob(0.05)) * 100) / 100), at: n };
      tests[id()] = { test: 'hop', date, left: [168 + 17 * k, 171 + 17 * k, 166 + 17 * k].map(r1), right: [189 + 7 * k, 192 + 7 * k, 188 + 7 * k].map(r1), at: n };
      tests[id()] = { test: 'ankle', date, left: [r1(8.4 + 1.6 * k)], right: [r1(9.6 + 0.9 * k)], at: n }; tests[id()] = { test: 'hrr', date, method: 'watch', trials: [Math.round(27 + 8 * k)], at: n };
    };
    full(start, 0); [7, 14, 21, 35, 42, 49].forEach(d => jump(E.addDays(start, d), 55 + 4.6 * d / 58 + (d === 42 ? -0.8 : 0)));
    for (const w of P.schedule(profile)) for (const s of w.sessions) {
      if (s.date >= today) continue;
      if (s.type === 'T') { full(s.date, w.n === 4 ? 0.45 : 0.95); continue; }
      if (rnd() < 0.12) continue;
      const full0 = P.session(profile, s, null); log[id()] = { kind: 'train', date: s.date, key: s.key, title: s.name, rpe: s.type === 'B' ? 6 : 7, mins: full0.mins + Math.round(wob(6)), contacts: full0.contacts, pain: rnd() > 0.8 ? 2 : 0, items: [], at: n };
    }
    for (let i = 1; i < 58; i++) { const date = E.addDays(start, i); if (E.dow(date) === gameDay && rnd() > 0.15) log[id()] = { kind: 'play', what: 'game', sport: ['bball', 'ult', 'afb'][i % 3], date, rpe: 8, mins: 60 + Math.round(wob(20)), pain: 0, at: n }; }
    for (let i = 0; i < 24; i++) { const date = E.addDays(start, 1 + Math.floor(i * 2.4)); if (date < today) log[id()] = { kind: 'train', date, key: 'posture', title: i % 2 ? 'Posture: hold it' : 'Posture: open up', rpe: 3, mins: 11, contacts: 0, pain: 0, items: [], at: n }; }
    [[1, 14.2], [29, 13.1], [57, 11.9]].forEach(([d, v]) => { tests[id()] = { test: 'ear', date: E.addDays(start, d), trials: [v, r1(v + 0.3), r1(v - 0.2)], at: n }; });
    return { profile, log, tests, health: months };
  };
});
