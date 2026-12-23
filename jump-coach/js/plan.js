/* The 12-week plan: which sessions, on which days, with what in them, and how a session changes on a bad day.
   Pure functions again, so every combination of level, kit, days and sports can be tested without a page. */
(function (root, make) {
  const node = typeof module !== 'undefined' && module.exports;
  const api = node ? make(require('./engine.js'), require('./library.js')) : make(root.JFC.engine, root.JFC.library);
  if (node) module.exports = api; else root.JFC.plan = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function (E, Lib) {
  'use strict';
  const { EX, pick } = Lib, { addDays, diffDays, dow } = E;

  const PHASES = [
    { n: 1, name: 'Land and load', weeks: [1, 4], why: 'Learn to brake, build base strength and wake up your ankles. Skipping this is how people get sore knees.' },
    { n: 2, name: 'Get strong', weeks: [5, 8], why: 'Heavier leg work and sharper cuts. More force to jump with.' },
    { n: 3, name: 'Turn it into height', weeks: [9, 12], why: 'Less grinding, more speed. Big jumps with full rests, then freshen up and test.' },
  ];
  const TYPES = {
    A: { name: 'Jump and strength', hard: 2 }, B: { name: 'Footwork', hard: 1 }, C: { name: 'Spring and hips', hard: 2 }, D: { name: 'Game speed', hard: 1 }, T: { name: 'Test day', hard: 1 },
  };
  const phaseOf = w => PHASES[w <= 4 ? 0 : w <= 8 ? 1 : 2];
  const isEasy = w => w === 4 || w === 8, isTaper = w => w === 12, isTest = w => w % 4 === 0;
  const CAP = { new: 100, some: 120, adv: 140 }; // foot contacts in one session

  const DRILLS = {
    bball: { 1: ['b_close', 'b_lane', 'b_drop'], 2: ['b_zig', 'b_hop', 'b_close'], 3: ['b_euro', 'b_hop', 'b_close'], jump: 'b_reb' },
    afb: { 1: ['a_w', 'a_hip'], 2: ['a_slant', 'a_out', 'a_hip'], 3: ['a_slant', 'a_w', 'a_out'], jump: 'a_high' },
    soc: { 1: ['s_jock', 's_curve'], 2: ['s_inout', 's_curve'], 3: ['s_inout', 's_jock'], jump: 's_head' },
    ult: { 1: ['u_mark', 'u_under'], 2: ['u_under', 'u_clear', 'u_upline'], 3: ['u_upline', 'u_under', 'u_mark'], jump: 'u_sky' },
  };
  const CUTS = { 1: ['f_brake', 'f_sg', 'f_45'], 2: ['f_90', 'f_505', 'f_t'], 3: ['f_505', 'f_L', 'f_90'] };
  const RHYTHM = ['r_inout', 'r_lat', 'r_icky', 'r_hip', 'r_cross'];
  const GENTLE_DRILL = { bball: 'b_lane', afb: 'a_hip', soc: 's_jock', ult: 'u_mark' }; // low impact, for sore days

  /* Main lifts: sets, reps, effort (how hard out of 10), rest. One row per week. */
  const LIFT = [null, [3, 8, 6], [3, 8, 7], [3, 10, 7], [2, 8, 6], [4, 6, 7], [4, 5, 8], [4, 5, 8], [2, 5, 6], [3, 4, 8], [3, 3, 8], [3, 3, 8], [2, 3, 6]];
  function lift(w, level, eq) {
    let [sets, reps, rpe] = LIFT[w];
    if (level === 'new') { sets = Math.min(sets, 3); reps = Math.max(reps, 5); rpe = Math.min(rpe, 7); }
    if (eq === 'none') { reps = w <= 4 ? 12 : w <= 8 ? 10 : 8; } // no weights: slower and longer instead of heavier
    return { sets, reps, rpe, rest: w <= 4 ? 75 : w <= 8 ? 105 : 120 };
  }

  /* ---------- training in a living room ----------
     The floor needed is about 6 by 6 feet (2 by 2 m). The ceiling and the neighbours decide the rest.
     Going up onto your toes lifts you before you even leave the floor. A wall-touch test already counts that, a filmed or typed one does not. */
  const RANK = { still: 0, hop: 1, head: 2, up: 3 }, MODE = { quiet: 0, low: 1, hips: 2, full: 3 }, TOES = 10, SPARE_AIR = 10, CEILING = 244;
  function roomOf(profile, best) {
    const h = profile.height || 178, reach = profile.reach || h * 1.33, ceiling = profile.ceiling || CEILING, eq = profile.homeEq || (profile.eq === 'db' ? 'db' : 'none');
    const jump = best ? best.v + (best.method === 'wall' ? 0 : TOES) : (profile.base || { new: 45, some: 55, adv: 65 }[profile.level] || 55) + TOES, gap = ceiling - h - jump;
    const mode = profile.quiet || ceiling - h < 25 ? 'quiet' : ceiling - reach - jump >= SPARE_AIR ? 'full' : gap >= SPARE_AIR ? 'hips' : 'low';
    return { mode, gap, ceiling, eq, guess: !best && !profile.base };
  }
  const fits = (id, room) => !!EX[id] && EX[id].room != null && RANK[EX[id].room] <= MODE[room.mode];
  const ROOM_CUTS = ['c_slide', 'c_stick', 'c_drop'], ROOM_FEET = ['r_vee', 'r_inout', 'r_turn'];
  const ROOM_NOTE = { // how a move changes when there is no space to travel, or no height
    r_inout: 'On the spot: one box, no travelling forward.', react: 'One step out and one step back.', skater: 'Short leaps, about 3 ft (1 m).', calf: 'Flat floor is fine if you have no step.', easy: 'Outside if you can, or march on the spot.', nordic: 'Hook your heels under a sofa.',
  };
  const roomNote = (i, room) => { const n = i.id === 'psj' && room.mode === 'hips' ? 'Hands on your hips. The ceiling is too low to reach up.' : i.id === 'react' && MODE[room.mode] < 2 ? 'One step out and one step back. On a jump call, go up onto your toes.'   : room.mode === 'quiet' && ROOM_CUTS.includes(i.id) ? 'Quiet feet. Place each step instead of stamping it.' : ROOM_NOTE[i.id]; return n && !i.note ? { ...i, note: n } : i; };

  /* ---------- what goes in each session ----------
     pr = priority. When time is short, 3s go first, then 2s. 1s always stay. */
  function build(type, ctx) {
    const { week: w, level, eq, sports, days } = ctx, P = phaseOf(w).n, easy = isEasy(w), taper = isTaper(w);
    const k = (easy ? 0.65 : taper ? 0.55 : 1) * (level === 'new' ? 0.8 : level === 'adv' ? 1.15 : 1);
    const vol = (sets, min = 2) => Math.max(min, Math.round(sets * k));
    const less = easy || taper, L = lift(w, level, eq), acc = less ? 2 : 3;
    const it = (slot, pr, id, sets, dose, rest, more) => ({ slot, pr, id, sets, ...dose, rest, ...more });
    const jump = (pr, id, sets, reps, rest, more) => it('jump', pr, id, vol(sets), { reps }, rest, more);
    const heavy = (pr, id, more) => it('lift', pr, id, L.sets, { reps: L.reps }, L.rest, { rpe: L.rpe, ...more });
    const drill = (pr, id, rounds, rest = 45) => it('feet', pr, id, vol(rounds), { rounds: 1 }, rest);
    // Sports take turns, so two or three sports all get covered every week.
    const n = sports.length, sportAt = i => sports[(w - 1 + i) % n];
    const sport = i => { const list = DRILLS[sportAt(i)][P]; return list[Math.floor((w - 1 + i) / n) % list.length]; };
    const cut = CUTS[P][(w - 1) % 3], rhythm = i => RHYTHM[(w - 1 + i) % RHYTHM.length];
    const canDepth = level !== 'new';
    const spring = { 1: ['pogo', 3, 15], 2: ['pogo', 3, 20], 3: ['pogo', 3, 20] }[P];

    const JUMPS = {
      1: [jump(1, 'psj', 4, 3, 75), jump(2, 'broad', 3, 3, 75)],
      2: [jump(1, 'cmj', 4, 3, 90), jump(2, 'broad', 3, 3, 75)],
      3: [canDepth ? jump(1, 'depth', 4, 3, 90) : jump(1, 'box', 4, 3, 75), jump(1, 'appr', 5, 2, 100)],
    }[P];
    const squat = heavy(1, 'squat'), hinge = heavy(1, 'hinge');
    const single = P === 1 ? it('lift', 2, 'split', acc, { reps: 8 }, 60, { rpe: 7 }) : P === 2 ? it('lift', 2, eq === 'none' ? 'slsq' : 'rfess', acc, { reps: 6 }, 75, { rpe: 8 }) : eq === 'none' ? it('lift', 2, 'stepup', acc, { reps: 6 }, 60, { rpe: 7 }) : jump(2, 'loadj', 3, 4, 90);
    const ham = it('lift', 2, ctx.anchor === false ? 'slide' : P === 1 ? 'slide' : 'nordic', acc, { reps: P === 1 ? 6 : P === 2 ? 5 : 4 }, 75);
    const calf = it('lift', 2, 'calf', acc, { reps: 12 }, 40, { rpe: 8 }), soleus = it('lift', 2, 'soleus', acc, { reps: 15 }, 40, { rpe: 8 });
    const react = it('feet', 1, 'react', vol(P === 3 ? 4 : 3), { secs: 20 }, 60);

    let list;
    if (ctx.room) {
      const can = id => fits(id, ctx.room), some = (...xs) => xs.filter(x => x && can(x.id)), tall = can('hipjump'), hop = can('pogo'), cutAt = i => ROOM_CUTS[(w - 1 + i) % 3], feetAt = i => ROOM_FEET[(w - 1 + i) % 3];
      const cuts = (pr, i, sets = 3) => it('feet', pr, cutAt(i), vol(sets), { reps: 5 }, 35), beats = (pr, i) => it('feet', pr, feetAt(i), vol(3), { secs: 15 }, 25), fast = (pr, sets) => jump(pr, 'toes', sets, 5, 60);
      const high = P === 1 ? 'psj' : can('cmj') ? 'cmj' : 'hipjump', lunge = single.id === 'stepup' || (single.id === 'loadj' && !tall) ? it('lift', 2, 'slsq', acc, { reps: 6 }, 60, { rpe: 7 }) : single;
      const main = { 1: [jump(1, high, 4, 3, 75), jump(2, 'skater', 3, 3, 50)], 2: [jump(1, high, 4, 3, 90), jump(2, 'twice', 3, 3, 75)], 3: [jump(1, 'twice', 4, 3, 90), jump(1, 'stepj', 4, 2, 90)] }[P];
      const power = tall ? some(...main) : [fast(1, P === 3 ? 5 : 4), ...some(P === 1 ? jump(2, 'skater', 3, 3, 50) : jump(2, 'slpogo', 3, 7, 45))];
      if (type === 'A') list = days === 2
        ? [...some(jump(2, ...spring, 45)), ...power, squat, hinge, cuts(2, 0), calf, it('core', 3, 'sidepl', 2, { secs: 30 }, 20)]
        : [...some(jump(2, ...spring, 45), P === 1 && jump(1, 'snap', 3, 4, 40)), ...power, squat, lunge, calf, it('core', 3, P === 1 ? 'sidepl' : 'cope', 2, { secs: P === 1 ? 30 : 20 }, 25)];
      else if (type === 'B') {
        const feet = [...some(beats(2, 0)), cuts(1, 0), cuts(1, 1), ...(days === 2 ? [] : [cuts(2, 2)]), react];
        list = days === 2 ? [...feet, ...(tall && P > 1 ? [jump(2, 'stepj', 3, 2, 80)] : some(jump(2, 'snap', 3, 4, 40))), lunge, ham, soleus]
          : [...feet, ...some(jump(3, 'line', 3, 14, 35)), it('core', 2, 'cope', 2, { secs: P === 1 ? 15 : 20 }, 30), it('lift', 3, 'tib', 2, { reps: 20 }, 30), it('mob', 3, 'ankle', 2, { reps: 10 }, 15)];
      } else if (type === 'C') {
        const hops = { 1: some(jump(2, 'line', 3, 14, 35), jump(2, 'snap', 3, 4, 40), jump(1, 'slpogo', 3, 6, 45)), 2: [...some(jump(2, 'slpogo', 3, 7, 45)), tall ? jump(1, 'stepj', 4, 2, 90) : fast(1, 4)], 3: [...some(jump(2, 'slpogo', 3, 7, 45)), ...(tall ? [jump(1, 'stepj', 4, 2, 90), jump(1, high, 3, 2, 90)] : [fast(1, 5)])] }[P];
        list = [...(hops.length ? hops : [fast(1, 4)]), hinge, ham, soleus, it('core', 3, 'deadbug', 2, { reps: 8 }, 25), it('lift', 3, 'bridge', 2, { reps: 10 }, 30)];
      } else if (type === 'D') list = [...some(beats(2, 1)), cuts(1, 1), cuts(1, 2), { ...react, sets: vol(4) }, ...some(jump(2, 'skater', 3, 3, 50)), it('hold', 2, 'iso', 3, { secs: 40 }, 45), it('hold', 3, 'calfiso', 2, { secs: 30 }, 30)];
      else return [];
      list = list.map(i => roomNote(i, ctx.room));
    } else if (type === 'A') {
      list = days === 2
        ? [jump(2, ...spring, 45), ...JUMPS, squat, hinge, drill(2, sport(0), 3), calf, it('core', 3, 'sidepl', 2, { secs: 30 }, 20)]
        : [jump(2, ...spring, 45), ...(P === 1 ? [jump(1, 'snap', 3, 4, 40)] : []), ...JUMPS, squat, single, calf, it('core', 3, P === 1 ? 'sidepl' : 'cope', 2, { secs: P === 1 ? 30 : 20 }, 25)];
    } else if (type === 'B') {
      const feet = [it('feet', 2, rhythm(0), vol(4), { secs: 12 }, 25), drill(1, cut, 4, 50), drill(1, sport(days === 2 ? 1 : 0), 4), drill(n > 1 ? 1 : 2, sport(days === 2 ? 2 : 1), 4), react];
      list = days === 2
        ? [...feet, P === 1 ? jump(2, 'pen', 3, 3, 40) : jump(2, 'appr', 3, 2, 90), single, ham, soleus]
        : [...feet, ...(n > 2 ? [drill(2, sport(2), 3)] : []), P === 1 ? jump(3, 'line', 3, 14, 35) : jump(3, 'skater', 3, 3, 50), it('core', 2, 'cope', 2, { secs: P === 1 ? 15 : 20 }, 30), it('lift', 3, 'tib', 2, { reps: 20 }, 30), it('mob', 3, 'ankle', 2, { reps: 10 }, 15)];
    } else if (type === 'C') {
      const hops = { 1: [jump(2, 'line', 3, 14, 35), jump(1, 'pen', 4, 3, 40), jump(2, 'snap', 3, 4, 40)], 2: [jump(2, 'slpogo', 3, 7, 45), jump(2, 'hurdle', 3, 5, 60), jump(1, 'appr', 4, 2, 100)], 3: [canDepth ? jump(2, 'bound', 3, 4, 90) : jump(2, 'skip', 3, 6, 60), jump(1, 'one', 4, 2, 90), jump(1, 'appr', 3, 2, 100)] }[P];
      list = [...hops, hinge, ham, soleus, it('core', 3, 'deadbug', 2, { reps: 8 }, 25), it('lift', 3, 'bridge', 2, { reps: 10 }, 30)];
    } else if (type === 'D') {
      list = [it('feet', 2, rhythm(2), vol(3), { secs: 12 }, 25), drill(1, sport(n > 1 ? 1 : 1), 3), drill(2, sport(2), 3), { ...react, sets: vol(4) },
        P === 1 ? jump(1, 'skater', 3, 3, 50) : jump(1, DRILLS[sportAt(0)].jump, 4, 2, 75), ...(P > 1 && !less ? [it('feet', 2, 'shut', 3, { rounds: 1 }, 90)] : []),
        it('hold', 2, 'iso', 3, { secs: 40 }, 45), it('hold', 3, 'calfiso', 2, { secs: 30 }, 30)];
    } else return [];
    // The same drill twice in a session is dull and overloads one pattern.
    const seen = new Set(); return list.filter(i => !seen.has(i.id) && seen.add(i.id));
  }

  // One extra block aimed at whatever the tests say is holding you back.
  function focusItem(link, w, room) {
    if (room && link && !fits({ side: 'split', ankle: 'ankle', approach: 'stepj', spring: 'pogo' }[link.id] || 'split', room)) return null;
    if (room && link && link.id === 'approach') return { slot: 'focus', pr: 1, id: 'stepj', sets: 3, reps: 2, rest: 60, note: 'Extra practice on the steps that feed your run-up jump.' };
    if (!link) return w <= 4 ? { id: 'ankle', sets: 2, reps: 10, rest: 15 } : null;
    const f = {
      side: { id: w <= 8 || room ? 'split' : 'stepup', sets: 2, reps: 8, rest: 60, rpe: 7, only: link.side, note: `Extra work for your ${link.side} leg only.` },
      ankle: { id: 'ankle', sets: 3, reps: 12, rest: 15, note: 'Extra ankle range, before you load it.' },
      approach: { id: 'pen', sets: 3, reps: 3, rest: 40, note: 'Extra practice on the steps that feed your run-up jump.' },
      spring: { id: 'pogo', sets: 3, reps: 15, rest: 40, note: 'Extra quick contacts. Off the floor fast.' },
    }[link.id];
    return f ? { slot: 'focus', pr: 1, ...f } : null;
  }

  /* ---------- time and foot contacts ---------- */
  const QUICK = new Set(['pogo', 'line', 'slpogo']);
  function workSecs(i) {
    const e = pick(i.id, i.eq), sides = e.sided && !i.only ? 2 : 1;
    if (i.secs) return i.secs * sides;
    if (i.rounds) return 10 * i.rounds * sides;
    return i.reps * sides * (QUICK.has(i.id) ? 0.5 : e.lift || e.group === 'core' || e.group === 'back' || e.group === 'calf' ? 3.6 : e.group === 'mob' ? 3 : 5);
  }
  const itemSecs = i => i.sets * workSecs(i) + (i.sets - 1) * i.rest + 40;
  const WARM = m => m <= 30 ? 5 : 7;
  const totalMins = (items, mins) => Math.round(WARM(mins) + items.reduce((s, i) => s + itemSecs(i), 0) / 60);
  function contactsOf(items) {
    return Math.round(items.reduce((s, i) => { const e = EX[i.id]; return s + (i.reps && e.contacts ? i.sets * i.reps * e.contacts * (e.sided && !i.only ? 2 : 1) : 0); }, 0));
  }
  function fit(items, mins, level) {
    let list = items.map(i => ({ ...i })); const over = () => totalMins(list, mins) > mins + 2;
    for (const pr of [3, 2]) while (over()) { const i = list.map(x => x.pr).lastIndexOf(pr); if (i < 0) break; list.splice(i, 1); }
    while (over()) { const big = list.filter(i => i.sets > 2).sort((a, b) => itemSecs(b) - itemSecs(a))[0]; if (!big) break; big.sets--; }
    while (contactsOf(list) > CAP[level]) { const q = list.filter(i => EX[i.id].contacts && i.reps).sort((a, b) => contactsOf([b]) - contactsOf([a]))[0]; if (q.sets > 2) q.sets--; else if (q.reps > 2) q.reps -= Math.max(1, Math.round(q.reps * 0.15)); else break; }
    return list;
  }

  /* ---------- the calendar ---------- */
  const perms = a => a.length < 2 ? [a] : a.flatMap((x, i) => perms([...a.slice(0, i), ...a.slice(i + 1)]).map(p => [x, ...p]));
  // Puts jump days at least two days apart where the week allows it, and keeps heavy work off the day before a game.
  function order(days, play) {
    const n = days.length, types = ['A', 'B', 'C', 'D'].slice(0, n), hard = t => TYPES[t].hard === 2 || n === 2;
    let best = null;
    for (const p of perms(types)) {
      let cost = 0;
      p.forEach((t, i) => {
        if (play.includes((days[i] + 1) % 7)) cost += hard(t) ? 3 : t === 'D' ? 1 : 0.6;
        if (play.includes(days[i])) cost += hard(t) ? 4 : 1;
        p.forEach((u, j) => { if (j > i && hard(t) && hard(u)) { const gap = Math.min((days[j] - days[i] + 7) % 7, (days[i] - days[j] + 7) % 7); cost += gap < 2 ? 6 : gap < 3 ? 0.4 : 0; } });
        cost += i * (t === 'A' ? 0.05 : 0);
      });
      if (!best || cost < best.cost - 1e-9) best = { cost, p };
    }
    return best.p;
  }
  const cleanDays = d => [...new Set(d || [])].filter(x => x >= 0 && x < 7).sort((a, b) => a - b).slice(0, 4);

  function schedule(profile) {
    const days = cleanDays(profile.days), use = days.length ? days : [0, 2, 4], play = profile.play || [], seq = order(use, play), weeks = [];
    const typeOn = Object.fromEntries(use.map((d, i) => [d, seq[i]])), block = profile.block || 1;
    for (let w = 1; w <= 12; w++) {
      const start = addDays(profile.start, (w - 1) * 7), sessions = [];
      for (let i = 0; i < 7; i++) { const date = addDays(start, i), t = typeOn[dow(date)]; if (t) sessions.push({ type: t, date, week: w }); }
      if (isTest(w)) { const last = sessions[sessions.length - 1]; last.was = last.type; last.type = 'T'; }
      for (const s of sessions) { s.key = `b${block}w${w}${s.type}`; s.name = TYPES[s.type].name; }
      weeks.push({ n: w, start, end: addDays(start, 6), phase: phaseOf(w), easy: isEasy(w), taper: isTaper(w), test: isTest(w), sessions });
    }
    return weeks;
  }

  // The full content of one planned session. `link` is the weak link from the tests, `room` the living room it has to fit in, if any.
  function session(profile, s, link, room) {
    const eq = room ? room.eq : profile.eq || 'none', level = profile.level || 'some', mins = profile.mins || 45, sports = profile.sports && profile.sports.length ? profile.sports : ['bball'];
    if (s.type === 'T') return { ...s, items: [], mins: 30, contacts: 0, tests: ['jump', 'appr', 'shuttle', 'hop', 'ankle'] };
    const base = build(s.type, { week: s.week, level, eq, sports, days: cleanDays(profile.days).length || 3, room });
    const f = focusItem(link, s.week, room);
    if (f && !(isTaper(s.week)) && (link ? true : s.type === 'A' || s.type === 'C')) {
      const same = base.findIndex(i => i.id === f.id);
      if (same >= 0 && !f.only) base[same] = { ...base[same], pr: 1, sets: Math.min(base[same].sets + 1, 5), note: f.note };
      else if (f.only || same < 0) base.splice(f.id === 'ankle' || f.id === 'pen' || f.id === 'pogo' ? 0 : base.length, 0, { slot: 'focus', pr: 1, ...f, key: 'focus' });
    }
    const items = fit(base.map(i => ({ ...i, eq })), mins, level);
    return { ...s, items, mins: totalMins(items, mins), warm: WARM(mins), contacts: contactsOf(items), ...(room ? { room } : {}) };
  }

  /* ---------- posture ----------
     Two short routines that take turns: one opens the chest, upper back and hips, the other strengthens what holds them there.
     They sit beside the plan, count as easy work, and never stand in for a planned session. */
  const POSTURE_GOAL = 3; // a week
  const AVOID = { knee: ['mob', 'birddog', 'sidepl'], ankle: ['sidepl'], hip: ['mob', 'birddog', 'bow', 'sidepl', 'row'], back: ['mob', 'bow', 'cobra', 'row', 'birddog'], other: ['chintuck', 'angel', 'bow', 'door', 'cobra', 'row', 'birddog', 'sidepl'] };
  function posture(profile, { n = 0, week = 1, pain = { level: 'ok' }, eq } = {}) {
    const P1 = phaseOf(E.clamp(week, 1, 12)).n, sore = pain.level !== 'ok' ? pain.where || 'other' : null, no = AVOID[sore] || [], open = n % 2 === 0;
    const it = (id, sets, dose, rest) => ({ slot: 'posture', pr: 1, id, eq: eq || profile.homeEq || (profile.eq === 'none' || !profile.eq ? 'none' : 'db'), sets, ...dose, rest });
    const reps = [8, 10, 12][P1 - 1], more = P1 > 1 ? 3 : 2;
    const slow = { note: 'Hold each one for 3 seconds.' };
    const sets = open
      ? [it('chintuck', 2, { reps: 8, ...slow }, 15), it('bow', 2, { secs: 40 }, 15), it('door', 2, { secs: 30 }, 15), it('mob', 1, { secs: 45 }, 0), it('angel', more, { reps }, 20)]
      : [it('cobra', 2, { reps, ...slow }, 25), it('row', more, { reps }, 35), it('birddog', 2, { reps: P1 === 1 ? 5 : 6, ...slow }, 15), it('sidepl', 2, { secs: [20, 25, 30][P1 - 1] }, 15)];
    const items = sets.filter(i => !no.includes(i.id)), cut = items.length < sets.length;
    for (const i of [it('chintuck', 2, { reps: 8, ...slow }, 15), it('deadbug', 2, { reps: 8 }, 20), it('bridge', 2, { reps: 8 }, 25), it('breath', 1, { secs: 120 }, 0)]) if (items.length < 4 && !no.includes(i.id) && !items.some(x => x.id === i.id)) items.push(i);
    const changes = cut ? [`Moves that touch a sore ${sore === 'other' ? 'spot' : sore} are left out today.`] : [];
    return { type: 'P', key: 'posture', name: open ? 'Posture: open up' : 'Posture: hold it', open, items, warm: 0, contacts: 0, mins: Math.round(items.reduce((s, i) => s + itemSecs(i), 0) / 60), posture: true, changes };
  }
  const postureDone = (log, from, to) => log.filter(e => e.key === 'posture' && (!from || e.date >= from) && (!to || e.date <= to));

  /* ---------- changing a session on the day ---------- */
  const HOLD = { knee: 'iso', ankle: 'calfiso', hip: 'bridge', back: 'deadbug', other: 'iso' };
  // Nothing may kneel on, stretch, or hang weight from a sore place. What stands in for each move that would:
  const SPARE = {
    knee: { nordic: 'slide', mob: 'deadbug', sidepl: 'deadbug', cope: 'deadbug' },
    ankle: { ankle: 'deadbug', sidepl: 'deadbug', cope: 'deadbug' },
    hip: { mob: 'ankle', sidepl: 'deadbug', cope: 'deadbug' },
    back: { mob: 'ankle' }, other: { sidepl: 'deadbug', cope: 'deadbug' },
  };
  const DOSE = { slide: { sets: 2, reps: 8, rest: 60 }, deadbug: { sets: 2, reps: 8, rest: 20 }, ankle: { sets: 2, reps: 10, rest: 15 }, sidepl: { sets: 2, secs: 25, rest: 20 }, mob: { sets: 2, secs: 45, rest: 10 }, easy: { sets: 1, secs: 480, rest: 0 } };
  function recovery(s, profile, pain) {
    const sore = pain && pain.level !== 'ok' ? pain.where || 'other' : null, spare = SPARE[sore] || {}, mid = sore === 'back' || sore === 'hip' ? ['ankle'] : [...new Set(['mob', 'sidepl'].map(id => spare[id] || id))];
    const items = [{ slot: 'rec', id: 'easy', sets: 1, secs: 600, rest: 0 }, ...mid.map(id => ({ slot: 'rec', id, ...DOSE[id] })), { slot: 'rec', id: 'breath', sets: 1, secs: 240, rest: 0 }].map(i => ({ pr: 1, eq: 'none', ...i }));
    if (s.room) items.forEach((i, k) => { items[k] = roomNote(i, s.room); });
    return { ...s, name: 'Recovery', items, mins: totalMins(items, 30) - 5, warm: 0, contacts: 0, recovery: true };
  }
  function adapt(s, { zone, pain = { level: 'ok' } }, profile) {
    if (s.type === 'T') {
      const why = pain.level === 'stop' ? 'Testing on a sore joint gives you a bad number and a worse joint. Move it to a better day.' : pain.level === 'care' || zone === 'recover' ? 'You are not fresh, so today would undersell you. Test in a day or two if you can.' : null;
      return { ...s, changes: why ? [why] : [] };
    }
    if (pain.level === 'stop') return { ...recovery(s, profile, pain), changes: [`Pain is ${pain.pain}/10, so there is no jumping, cutting or heavy lifting today.`] };
    if (zone === 'recover') return { ...recovery(s, profile, pain), changes: ['Your check-in says recover, so today is easy movement. The hard session keeps for tomorrow.'] };
    const eq = s.room ? s.room.eq : profile.eq || 'none', changes = []; let items = s.items.map(i => ({ ...i }));
    if (pain.level === 'care') {
      const hard = items.filter(i => EX[i.id].impact >= 2), hold = HOLD[pain.where] || 'iso', spare = SPARE[pain.where] || {}, gentle = s.room ? ['c_slide', 'c_drop'] : (profile.sports || ['bball']).map(x => GENTLE_DRILL[x]);
      let g = 0; const used = new Set();
      items = items.flatMap(i => {
        const e = EX[i.id];
        if (e.fast) return []; // nothing quick on a sore joint, even without a landing
        if (e.impact >= 2) { if (i.slot === 'feet') while (g < gentle.length) { const id = gentle[g++]; if (!items.some(x => x.id === id)) return [{ ...i, id }]; } return []; }
        if (pain.where === 'back' && (i.id === 'hinge' || i.id === 'squat')) return [];
        const to = spare[i.id]; if (to) { if (to === hold || used.has(to) || items.some(x => x.id === to)) return []; used.add(to); return [{ slot: i.slot, pr: i.pr, eq: 'none', id: to, ...DOSE[to] }]; }
        if (e.contacts && i.reps) return [{ ...i, sets: Math.max(1, Math.round(i.sets / 2)) }];
        return [i.rpe ? { ...i, rpe: Math.min(i.rpe, 7) } : i];
      }).filter(i => i.id !== hold);
      const e = EX[hold];
      items.unshift({ slot: 'hold', pr: 1, id: hold, eq, sets: 4, ...(e.hold ? { secs: 45 } : { reps: 8 }), rest: 60, note: 'First, to settle the sore spot. It should feel no worse at the end.' });
      // Taking the jumps out can leave a short session nearly empty, so top it up with work that is safe for a sore joint.
      for (const [slot, id] of [['mob', 'ankle'], ['core', 'sidepl'], ['core', 'deadbug'], ['rec', 'easy']]) if (items.length < 4 && !spare[id] && !items.some(i => i.id === id)) items.push({ slot, id, pr: 2, eq: 'none', ...DOSE[id] });
      if (hard.length) changes.push('Hard landings and sharp cuts are out until the pain settles.');
      changes.push(items.some(i => EX[i.id].contacts && i.reps) ? 'Hops are halved, and steady holds come first.' : 'Steady holds come first.');
    }
    if (zone === 'ease') {
      items = items.map(i => i.slot === 'hold' ? i : ({ ...i, sets: i.sets > 2 ? i.sets - 1 : i.sets, rpe: i.rpe ? Math.min(i.rpe, 7) : i.rpe }));
      const swap = { depth: 'psj', bound: 'skip' };
      items = items.map(i => swap[i.id] && !items.some(x => x.id === swap[i.id]) ? { ...i, id: swap[i.id] } : i);
      changes.push('One set fewer on most things, and nothing to the limit.');
    }
    if (s.room) items = items.map(i => roomNote(i, s.room));
    return { ...s, items, mins: totalMins(items, profile.mins || 45), contacts: contactsOf(items), changes, ...(pain.level === 'care' ? { sore: pain.where || 'other' } : {}) };
  }

  /* ---------- words for a prescription ---------- */
  const secsText = s => s >= 120 && s % 60 === 0 ? `${s / 60} min` : `${s} s`;
  function rx(i) {
    const e = pick(i.id, i.eq), side = i.only ? `, ${i.only} leg` : e.sided ? (i.rounds ? ' each way' : ' each side') : '';
    if (i.rounds) return `${i.sets} ${i.sets === 1 ? 'round' : 'rounds'}${side}`;
    const dose = i.secs ? secsText(i.secs) : i.reps;
    return i.sets === 1 ? `${dose}${i.secs ? '' : ' reps'}${side}` : `${i.sets} × ${dose}${side}`;
  }
  const left = rpe => rpe >= 9 ? 'about 1 rep left in the tank' : rpe >= 8 ? '2 reps left in the tank' : rpe >= 7 ? '3 reps left in the tank' : '4 reps left in the tank';

  /* ---------- where the athlete is ---------- */
  const weekOf = (profile, date) => Math.floor(diffDays(profile.start, date) / 7) + 1;
  function status(profile, log, tests, date) {
    const weeks = schedule(profile), done = new Set(log.filter(e => e.key).map(e => e.key)), core = new Set(['jump', 'appr', 'shuttle', 'hop']);
    for (const w of weeks) for (const s of w.sessions) {
      s.done = s.type === 'T' ? new Set(tests.filter(t => core.has(t.test) && t.date >= w.start && t.date <= w.end).map(t => t.test)).size >= 2 : done.has(s.key);
      s.missed = !s.done && s.date < date;
    }
    const n = weekOf(profile, date), week = weeks[n - 1] || null, all = weeks.flatMap(w => w.sessions), due = all.filter(s => s.date < date || (s.date === date && s.done));
    const today = week ? week.sessions.find(s => s.date === date && !s.done) : null, doneToday = week ? week.sessions.find(s => s.date === date && s.done) : null;
    const catchUp = week ? week.sessions.filter(s => s.missed && s.type !== 'T').pop() || null : null;
    const next = all.find(s => s.date > date && !s.done) || null;
    return { weeks, n, week, today, doneToday, catchUp, next, before: n < 1, over: n > 12, planned: { due: due.length, done: due.filter(s => s.done).length } };
  }

  /* ---------- a session Claude wrote, checked before anyone trains with it ---------- */
  function checkCustom(raw, profile, room) {
    const eq = room ? room.eq : profile.eq || 'none', level = profile.level || 'some', list = Array.isArray(raw && raw.items) ? raw.items : [];
    const int = (v, lo, hi) => { v = Math.round(Number(v)); return isFinite(v) ? Math.min(hi, Math.max(lo, v)) : null; };
    const items = [];
    for (const r of list.slice(0, 10)) {
      const e = r && EX[r.id]; if (!e || r.id === 'warm' || items.some(x => x.id === r.id)) continue;
      if (room && !fits(r.id, room)) continue; if (e.eq === 'db' && eq === 'none') continue; if (level === 'new' && e.impact >= 3) continue;
      const i = { slot: ['rhythm', 'cut', 'sport', 'react'].includes(e.group) ? 'feet' : e.lift ? 'lift' : 'jump', pr: 2, id: r.id, eq, sets: int(r.sets, 1, 5) || 3, rest: int(r.rest, 15, 180) || 60 };
      if (e.group === 'cut' || e.group === 'sport') i.rounds = 1;
      else if (e.group === 'rhythm' || e.group === 'react' || e.hold || e.timed) i.secs = int(r.secs, 10, e.timed ? 900 : 60) || (e.timed ? 300 : 20);
      else i.reps = int(r.reps, 1, QUICK.has(r.id) ? 20 : 15) || 5;
      if (e.lift) i.rpe = 7;
      items.push(room ? roomNote(i, room) : i);
    }
    if (!items.length) return null;
    const out = fit(items, Math.max(20, Math.min(75, Number(raw.mins) || profile.mins || 45)), level);
    return { type: 'X', name: String(raw.name || 'Custom session').slice(0, 60), key: null, items: out, mins: totalMins(out, 45), warm: 7, contacts: contactsOf(out), ...(room ? { room } : {}) };
  }

  const goalFor = (base, level) => base * (level === 'new' ? 1.1 : level === 'adv' ? 1.05 : 1.08);

  return { PHASES, TYPES, CAP, phaseOf, isEasy, isTaper, isTest, schedule, session, adapt, rx, left, status, weekOf, contactsOf, totalMins, itemSecs, workSecs, order, checkCustom, goalFor, secsText, DRILLS, roomOf, fits, posture, postureDone, POSTURE_GOAL, CEILING };
});
