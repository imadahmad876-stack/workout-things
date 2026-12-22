/* The screens for setting up, checking in, training and testing. */
(function (root) {
  'use strict';
  const J = root.JFC, { html, useState, useEffect, useMemo, useRef } = root.htmPreact, E = J.engine, P = J.plan, { EX, SPORTS, GROUPS, TESTS, pick } = J.library;
  const { Icon, Sheet, Choice, Field, Stepper, Scale, Danger, Note, useStore, shortDate, nameDay, many, DAY, DAYS } = J.ui, { fmtTest, LenInput, verdict } = J.measure, { Pic, Thumb } = J.figure, { SessionList } = J.session;

  /* ---------- today's date, kept right if the page stays open overnight ---------- */
  function useToday() { const [d, set] = useState(E.iso()); useEffect(() => { const look = () => set(E.iso()), t = setInterval(look, 30000); document.addEventListener('visibilitychange', look); return () => { clearInterval(t); document.removeEventListener('visibilitychange', look); }; }, []); return d; }
  J.targetOf = p => (p.sports || []).map(s => SPORTS[s] && SPORTS[s].target).find(Boolean) || null;

  // Everything the screens share, worked out once whenever the records change.
  function derive(S, today) {
    const p = S.profile, loads = E.loadByDay(S.log), ready = E.readiness(S.days, today, loads, p.sleepGoal || 8), pain = E.painStatus(S.days, today, S.log), link = E.weakLink(S.tests, S.days, today, loads), st = P.status(p, S.log, S.tests, today);
    const jump = E.trend(S.tests, 'jump', p.start) || E.trend(S.tests, 'jump'), make = m => ({ ...P.adapt(P.session(p, m, link), { zone: ready.zone, pain }, p), sports: p.sports });
    return { p, loads, ready, pain, link, st, jump, make, units: p.units || 'in' };
  }
  const usePlan = () => { const S = useStore(), today = useToday(); const D = useMemo(() => S.profile ? derive(S, today) : null, [S, today]); return { S, today, ...D }; };

  /* ---------- setup ---------- */
  const usesInches = () => /-(US|LR|MM)\b/i.test(navigator.language || '') || navigator.language === 'en';
  const LEVELS = [['new', 'New to this', 'Little or no jump training'], ['some', 'Some training', 'I train most weeks'], ['adv', 'Experienced', 'I lift and jump regularly']];
  const KIT = [['none', 'Just space', 'Floor, wall, a step'], ['db', 'Dumbbells', 'Or a kettlebell'], ['gym', 'Full gym', 'Barbell, rack, boxes']];
  const PAIN_AT = [['knee', 'Knee'], ['ankle', 'Ankle or shin'], ['hip', 'Hip'], ['back', 'Back'], ['other', 'Somewhere else']];
  function SetupForm({ p, onSave, first }) {
    const today = E.iso(), [f, set] = useState({ sports: p.sports || ['bball', 'afb', 'ult'], units: p.units || (usesInches() ? 'in' : 'cm'), height: p.height ?? null, reach: p.reach ?? null, level: p.level || 'some', eq: p.eq || 'none', days: p.days || [0, 2, 4], play: p.play || [], mins: p.mins || 45, sleepGoal: p.sleepGoal || 8, goal: p.goal ?? null, pain: null, where: 'knee' }), [tried, tryIt] = useState(false), up = x => set({ ...f, ...x });
    const bad = { sports: !f.sports.length && 'Pick at least one sport.', height: (f.height == null || f.height < 110 || f.height > 235) && 'Enter your height.', reach: (f.reach == null || f.reach < 130 || f.reach > 320 || (f.height && f.reach < f.height * 1.08)) && (f.reach != null && f.height && f.reach < f.height * 1.08 ? 'Your reach should be well above your height. Measure with your arm straight up.' : 'Enter your standing reach, or use the estimate.'), days: f.days.length < 2 && 'Pick at least two days.' };
    const ok = !Object.values(bad).some(Boolean), err = k => tried && bad[k] || '';
    const save = () => { tryIt(true); if (!ok) { setTimeout(() => { const b = document.querySelector('.form .bad, .form .err'); b && b.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 30); return; } const { pain, where, ...rest } = f; if (rest.goal == null) delete rest.goal; onSave(rest, pain != null ? { pain, where } : null); };
    const est = f.height >= 110 && f.height <= 235 ? f.height * 1.33 : null;
    return html`<div class="form">
      <${Choice} label="What do you play?" multi options=${Object.entries(SPORTS).map(([k, v]) => [k, v.name])} value=${f.sports} onChange=${v => up({ sports: v })} />${err('sports') && html`<p class="err">${err('sports')}</p>`}
      <div class="pair"><${LenInput} label="Height" kind="reach" units=${f.units} value=${f.height} onChange=${v => up({ height: v })} error=${err('height')} id="f-height" />
      <div><${LenInput} label="Standing reach" hint="flat feet, one arm straight up" kind="reach" units=${f.units} value=${f.reach} onChange=${v => up({ reach: v })} error=${err('reach')} id="f-reach" />${est && f.reach == null && html`<button type="button" class="link" onClick=${() => up({ reach: E.round(est, 1) })}>Use an estimate, ${E.len(est, f.units, 'reach')}</button>`}</div></div>
      <${Choice} small label="Units" options=${[['in', 'Feet, inches, pounds'], ['cm', 'Metric']]} value=${f.units} onChange=${v => up({ units: v })} />
      <${Choice} label="How much jump or strength training have you done?" cls="stacked" options=${LEVELS} value=${f.level} onChange=${v => up({ level: v })} />
      <${Choice} label="What can you use?" cls="stacked" options=${KIT} value=${f.eq} onChange=${v => up({ eq: v })} />
      <${Choice} small label="Training days" hint="2 to 4, with a gap between where you can" multi max=${4} cls="days" options=${DAY.map((d, i) => [i, d])} value=${f.days} onChange=${v => up({ days: v })} />${err('days') && html`<p class="err">${err('days')}</p>`}
      <${Choice} small label="Game or practice days" hint="so hard jump days stay away from them" multi cls="days" options=${DAY.map((d, i) => [i, d])} value=${f.play} onChange=${v => up({ play: v })} />
      <${Choice} small label="Time per session" options=${[[30, '30 min'], [45, '45 min'], [60, '60 min']]} value=${f.mins} onChange=${v => up({ mins: v })} />
      <${Stepper} label="Sleep goal" unit="h" value=${f.sleepGoal} onChange=${v => v && up({ sleepGoal: v })} step=${0.5} min=${5} max=${12} from=${8} digits=${1} />
      ${!first && html`<${LenInput} label="Jump goal" hint="standing jump, by the end of week 12" units=${f.units} value=${f.goal} onChange=${v => up({ goal: v })} />`}
      ${first && html`<${Scale} label="Any joint or tendon pain today?" value=${f.pain} onChange=${v => up({ pain: v })} ends=${['None', 'Worst']} />${f.pain > 0 && html`<${Choice} small label="Where?" options=${PAIN_AT} value=${f.where} onChange=${v => up({ where: v })} />`}
      <p class="foot">This is general training advice. If you are injured, pregnant, or have a heart condition, check with a doctor before you start jumping.</p>`}
      <button class="btn main big-b" onClick=${save}>${first ? 'Build my plan' : 'Save changes'}</button></div>`;
  }
  function Welcome() {
    const S = useStore();
    return html`<section class="band wall-band"><div class="hero first"><${J.wall.Wall} height=${183} reach=${243} jump=${66} bare=${true} target=${{ name: 'Rim', cm: 304.8 }} label="An athlete at the top of a jump, fingertips above a basketball rim"><h1>Jump higher, move better</h1><p>A 12-week plan built around your sports, your week and how you slept.</p></${J.wall.Wall}></div></section>
      <section class="band plain"><div class="in split"><div class="aside"><h2>Set up your plan</h2><p>Two minutes. You can change any of it later.</p><ul class="facts"><li><${Icon} n="test" />Tests for jump height and footwork, with your phone camera or a stopwatch</li><li><${Icon} n="heart" />Sleep, resting heart rate, HRV and soreness decide how hard each day is</li><li><${Icon} n="progress" />Charts that show which gains are real and which are a lucky day</li></ul><button class="btn" onClick=${() => { J.store.startSample(J.sample(E.iso(), usesInches() ? 'in' : 'cm')); J.go('today'); }}>Look around with sample numbers</button><button class="btn" onClick=${() => J.open('backup')}>Restore a backup</button></div>
      <${SetupForm} p=${{}} first=${true} onSave=${(f, pain) => { J.store.saveProfile({ v: 1, block: 1, start: E.iso(), ...f }); if (pain) J.store.saveDay(E.iso(), pain); J.go('today'); }} /></div></section>`;
  }
  function Settings() {
    const S = useStore(), p = S.profile, waiting = S.waiting, b = J.draft.get('backup'), web = !!J.home && J.home.inBrowser();
    return html`<section class="band plain"><div class="in split setup"><div class="aside"><h1>Your setup</h1><p>Changes shape the rest of your plan. Finished sessions stay finished.</p></div>
      <${SetupForm} key=${p.units + S.sample} p=${p} onSave=${f => { J.store.saveProfile(f); J.toast('Saved. Your plan is updated.'); J.go('today'); }} />
      <div class="aside records"><h2>Your records</h2><p>${S.sample ? 'You are looking at sample numbers.' : J.solo ? `${web ? 'Kept in this browser and nowhere else. It can clear them if you stay away for a week.' : 'Kept on this phone and nowhere else.'} ${b ? `Last backup ${shortDate(b.date)}.` : 'No backup yet.'}` : S.sync === 'on' ? 'Saved to your account, where only you can read them.' : S.sync === 'local' ? 'Kept on this device only. Save a backup now and then.' : waiting ? `${many(waiting, 'change')} waiting to be saved.` : 'Connecting…'}</p>
        <div class="stack">${web && !S.sample && html`<button class="btn" onClick=${() => J.open('addhome')}><${Icon} n="addsq" />Add to your Home Screen</button>`}${J.garmin && !S.sample && html`<${J.garmin.Button} />`}<button class="btn" onClick=${() => J.open('import')}><${Icon} n="up" />Bring in health data</button>${!S.sample && html`<button class="btn" onClick=${() => J.open('backup')}><${Icon} n="down" />Back up or move</button>`}<button class="btn" onClick=${() => J.open('restart')}>Start a new 12 weeks</button>${!S.sample && html`<${Danger} sure="Tap again to erase it all" onDo=${() => { J.store.eraseAll(); ['session', 'chat', 'sample', 'backup', 'link'].forEach(k => J.draft.set(k, null)); J.toast('Everything is erased.'); J.go('today'); }}>Erase everything</${Danger}>`}</div></div></div></section>`;
  }
  function Restart({ onClose }) {
    const { S, p, units } = usePlan(), h = E.history(S.tests, 'jump'), v = h.length ? h[h.length - 1].v : null, goal = v ? P.goalFor(v, p.level) : null;
    return html`<${Sheet} title="Start a new 12 weeks" onClose=${onClose} foot=${html`<button class="btn" onClick=${onClose}>Not yet</button><button class="btn main" onClick=${() => { J.store.saveProfile({ block: (p.block || 1) + 1, start: E.iso(), base: v ? E.round(v, 1) : null, goal: goal ? E.round(goal, 1) : null }); J.toast('A new block starts today.'); onClose(); J.go('today'); }}>Start today</button>`}><p>Your results and history stay. The plan goes back to week 1 with fresh sessions${v ? `, your start line becomes ${E.len(v, units)} and your goal ${E.len(goal, units)}` : ''}.</p></${Sheet}>`;
  }

  /* ---------- morning check-in ---------- */
  const ENERGY = [[1, 'Flat'], [2, 'Low'], [3, 'OK'], [4, 'Good'], [5, 'Great']];
  function Checkin({ onClose, date }) {
    const S = useStore(), d0 = date || E.iso(), cur = S.days[d0] || {}, p = S.profile || {}, units = p.units || 'in', inch = units === 'in', w = cur.kg != null ? E.round(E.fromKg(cur.kg, units), 1) : '';
    const [mine, set] = useState({}), up = x => set({ ...mine, ...x }), f = { sleep: cur.sleep ?? null, sore: cur.sore ?? null, energy: cur.energy ?? null, pain: cur.pain ?? null, where: cur.where || 'knee', rhr: cur.rhr ?? '', hrv: cur.hrv ?? '', kg: w, ...mine }, // only what you change is yours: watch numbers can arrive while this is open
      n = v => v === '' || v == null ? null : parseFloat(String(v).replace(',', '.'));
    const lim = (v, a, b, t) => n(v) != null && !(n(v) >= a && n(v) <= b) ? t : '', bad = { rhr: lim(f.rhr, 25, 130, 'Resting heart rate is usually 35 to 100.'), hrv: lim(f.hrv, 3, 400, 'HRV is usually 15 to 200 ms.'), kg: lim(f.kg, inch ? 60 : 27, inch ? 500 : 230, 'Check the weight and the units.') };
    const save = () => { const next = { sleep: f.sleep, sore: f.sore, energy: f.energy, pain: f.pain, where: f.pain > 0 ? f.where : cur.where ?? null, rhr: n(f.rhr), hrv: n(f.hrv), kg: f.kg === w ? cur.kg ?? null : n(f.kg) == null ? null : E.round(E.toKg(n(f.kg), units), 2) }, patch = {}; for (const k in next) if ((next[k] ?? null) !== (cur[k] ?? null)) patch[k] = next[k]; if (Object.keys(patch).length) J.store.saveDay(d0, patch); onClose(); };
    return html`<${Sheet} title=${date && date !== E.iso() ? shortDate(date) : 'Morning check-in'} onClose=${onClose} foot=${html`<span class="foot">Fill in what you have.</span><button class="btn main" disabled=${Object.values(bad).some(Boolean)} onClick=${save}>Save</button>`}><div class="form">
      <${Stepper} label="Sleep last night" unit="h" value=${f.sleep} onChange=${v => up({ sleep: v })} step=${0.5} min=${0} max=${16} from=${p.sleepGoal ? p.sleepGoal - 0.5 : 7.5} digits=${1} />
      <${Scale} label="Leg soreness" value=${f.sore} onChange=${v => up({ sore: v })} ends=${['Fresh', 'Can’t do stairs']} />
      <${Choice} small label="Energy" options=${ENERGY} value=${f.energy} onChange=${v => up({ energy: v })} />
      <${Scale} label="Joint or tendon pain" value=${f.pain} onChange=${v => up({ pain: v })} ends=${['None', 'Worst']} />
      ${f.pain > 0 && html`<${Choice} small label="Where?" options=${PAIN_AT} value=${f.where} onChange=${v => up({ where: v })} />`}
      <div class="trio"><${Field} label="Resting heart rate" unit="bpm" mode="numeric" value=${f.rhr} onInput=${v => up({ rhr: v })} error=${bad.rhr} /><${Field} label="HRV" unit="ms" mode="numeric" value=${f.hrv} onInput=${v => up({ hrv: v })} error=${bad.hrv} /><${Field} label="Weight" unit=${inch ? 'lb' : 'kg'} value=${f.kg} onInput=${v => up({ kg: v })} error=${bad.kg} /></div>
      <p class="foot">From a watch, ring or strap. Your own normal takes about two weeks to learn. <button class="link" onClick=${() => J.open('import')}>Bring in past data</button></p></div></${Sheet}>`;
  }

  /* ---------- today ---------- */
  const ZONE = { go: ['good', 'Full session'], ease: ['warn', 'Slightly lighter'], recover: ['stop', 'Recovery day'] };
  function Ready({ ready, pain, day = {} }) {
    // A watch can fill in the night, but only you know about sore legs and pain.
    if (ready.score != null && day.auto && day.sore == null && day.energy == null && day.pain == null) return html`<button class="checkin" onClick=${() => J.open('checkin')}><${Icon} n="watch" size=${26} /><span><b>Your watch numbers are in</b><small>Readiness is ${ready.score} so far. Add soreness and any pain to finish it</small></span><i class="btn main">Check in</i></button>`;
    if (ready.score == null) return html`<button class="checkin" onClick=${() => J.open('checkin')}><${Icon} n="moon" size=${26} /><span><b>${pain.level === 'ok' ? 'How did you wake up?' : `Pain ${pain.pain}/10 noted`}</b><small>${pain.level === 'ok' ? 'Sleep, soreness and heart rate set how hard today is' : 'Add sleep and soreness to finish your check-in'}</small></span><i class="btn main">Check in</i></button>`;
    const [icon, word] = pain.level === 'stop' ? ['stop', 'No jumping'] : pain.level === 'care' && ready.zone === 'go' ? ['warn', 'Easy on the joint'] : ZONE[ready.zone], hits = ready.parts.filter(x => x.hit), names = hits.map(h => h.label.toLowerCase()), said = names.length > 1 ? `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}` : names[0], hurt = pain.level !== 'ok';
    // Pain decides the day whatever the score says, so then the score steps back.
    return html`<details class="ready"><summary>${hurt ? html`<span class="score sign"><${Icon} n=${icon} size=${44} /></span>` : html`<b class="score">${ready.score}</b>`}<span><b>${hurt ? '' : html`<${Icon} n=${icon} size=${20} />`}${word}</b><small>${hurt ? `Pain at ${pain.pain}/10 decides today. Readiness is ${ready.score} without it` : hits.length ? `${said[0].toUpperCase()}${said.slice(1)} ${hits.length > 1 ? 'are' : 'is'} holding you back` : 'Nothing in your numbers says hold back'}</small></span><${Icon} n="next" size=${20} /></summary>
      <dl>${ready.parts.map(x => html`<div class=${x.hit ? 'hit' : ''}><dt>${x.label}</dt><dd><b>${x.value}</b><span>${x.note}</span><i>${x.hit ? `−${x.hit}` : '0'}</i></dd></div>`)}</dl><p class="foot">Starts at 100 and loses points for each thing above. 80 and up is a full session, 60 to 79 is trimmed, under 60 is recovery. Pain overrides it. It is a rule of thumb, so trust how you feel. <button class="link" onClick=${() => J.open('checkin')}>Edit check-in</button></p></details>`;
  }
  function Hero({ S, p, jump, units, today }) {
    const v = jump && jump.now.v, c = jump && jump.change, age = jump ? E.diffDays(jump.now.date, today) : null, [num, unit] = v != null ? E.len(v, units).split(' ') : [], touch = v != null ? p.reach + v : null, t = J.targetOf(p), gap = t && touch != null ? touch - t.cm : null, met = E.goalMet(jump, p.goal);
    return html`<section class="band wall-band"><div class="hero"><${J.wall.Wall} height=${p.height} reach=${p.reach} jump=${v} goal=${p.goal} units=${units} target=${t} label=${v != null ? `Your fingertips reach ${E.len(touch, units, 'reach')}${p.goal ? `. Goal ${E.len(p.reach + p.goal, units, 'reach')}` : ''}` : `Your standing reach is ${E.len(p.reach, units, 'reach')}`}>
      ${v != null ? html`<h1>Standing jump</h1><p class="big">${num}<small>${unit}</small></p>
        <p class="delta">${c && c.level !== 'noise' ? html`<${Icon} n=${c.good ? 'up' : 'down'} size=${20} />${E.len(Math.abs(c.delta), units)} ${c.good ? 'up' : 'down'} since ${shortDate(jump.base.date)}` : c ? `Steady since ${shortDate(jump.base.date)}` : jump.mixed ? `Measured a new way, ${shortDate(jump.now.date)}` : `First mark, ${shortDate(jump.now.date)}`}</p>
        ${met === 'met' && html`<p class="delta"><${Icon} n="good" size=${20} />Goal reached</p>`}
        ${t && html`<p class="gap">${gap >= 0 ? `Over the ${t.name.toLowerCase()} by ${E.len(gap, units)}` : `${E.len(-gap, units)} under the ${t.name.toLowerCase()}`}</p>`}
        ${met === 'met' && age < 7 ? html`<button class="btn main" onClick=${() => J.toast(`Your next goal is ${E.len(J.measure.nextGoal(v), units)}.`)}>Set the next goal</button>` : html`<button class=${'btn' + (age >= 7 ? ' main' : ' on-wall')} onClick=${() => J.open('test', { id: 'jump' })}>${age >= 7 ? 'Time to test again' : 'Test again'}</button>`}`
      : html`<h1 class="first-h">Set your first mark</h1><p>Three jumps, about five minutes. Every gain is measured from it.</p><button class="btn main" onClick=${() => J.open('test', { id: 'jump' })}>Measure my jump</button>`}
    </${J.wall.Wall}></div></section>`;
  }
  const SHORT = { A: 'Jump', B: 'Feet', C: 'Spring', D: 'Speed', T: 'Test' };
  function WeekStrip({ w, S, p, today }) {
    return html`<ol class="week">${[0, 1, 2, 3, 4, 5, 6].map(i => { const d = E.addDays(w.start, i), s = w.sessions.find(x => x.date === d), played = S.log.find(e => e.kind === 'play' && e.date === d), usual = !played && d >= today && (p.play || []).includes(E.dow(d)), state = s ? s.done ? 'done' : s.missed ? 'missed' : 'due' : 'rest';
      return html`<li class=${`${state}${d === today ? ' today' : ''}`}><span>${DAY[E.dow(d)]}</span><button disabled=${!s} onClick=${() => s && J.peek(s)} aria-label=${`${DAYS[E.dow(d)]}: ${s ? `${s.name}, ${state === 'done' ? 'done' : state === 'missed' ? 'missed' : 'planned'}` : 'rest'}${played ? ', played' : ''}`}>${state === 'done' ? html`<${Icon} n="check" size=${20} />` : +d.slice(8)}</button>${s ? html`<b>${SHORT[s.type]}</b>` : played || usual ? '' : html`<b>Rest</b>`}${played || usual ? html`<em class=${usual ? 'soon' : ''}><${Icon} n="ball" size=${15} />${played ? 'Played' : 'Play'}</em>` : ''}</li>`; })}</ol>`;
  }
  function Vitals({ S, today, p }) {
    const a = k => { const v = E.windowVals(S.days, k, today, 7); return v.length ? E.mean(v) : null; }, h = E.hrvStatus(S.days, today), r = E.rhrStatus(S.days, today), sl = a('sleep'), rh = a('rhr'), hv = a('hrv'), full = k => { const v = E.windowVals(S.days, k, today, 7, 1); return v.length ? E.mean(v) : null; }, st = full('steps'), ate = full('ate'), kc = E.windowVals(S.days, 'kcal', today, 7).reduce((x, y) => x + y, 0), big = v => Math.round(v).toLocaleString();
    const row = (icon, name, v, note) => html`<li><${Icon} n=${icon} /><span>${name}</span><b>${v}</b><small>${note}</small></li>`;
    if (sl == null && rh == null && hv == null && st == null && ate == null && !kc) return html`<div class="empty"><p>No sleep or heart numbers yet. Check in each morning, or bring in what your watch already knows.</p><div class="row">${J.garmin && !S.sample && html`<${J.garmin.Button} />`}<button class="btn" onClick=${() => J.open('import')}><${Icon} n="up" />Bring in health data</button></div></div>`;
    return html`<ul class="vitals">${sl != null && row('moon', 'Sleep', `${E.round(sl, 1)} h`, sl >= (p.sleepGoal || 8) - 0.5 ? 'on target' : `goal ${p.sleepGoal || 8} h`)}${rh != null && row('heart', 'Resting heart rate', `${Math.round(rh)} bpm`, r.ready ? `usual ${Math.round(r.base)}` : 'learning your normal')}${hv != null && row('spark', 'HRV', `${Math.round(hv)} ms`, h.ready ? h.state === 'low' ? 'under your range' : h.state === 'high' ? 'above your range' : 'in your range' : 'learning your normal')}${st != null && row('steps', 'Steps', big(st), 'a day')}${ate != null && row('fork', 'Calories eaten', big(ate), 'a day')}${kc > 0 && row('flame', 'Workout calories', big(kc), 'total for 7 days')}</ul>${J.garmin && !S.sample && html`<${J.garmin.Line} />`}`;
  }
  const TestRow = ({ id, S, units, today, start }) => { const T = TESTS[id], h = E.history(S.tests, id), n = h[h.length - 1], fresh = n && start && n.date >= start; return html`<li><button onClick=${() => J.open('test', { id })}><${Thumb} ex=${EX[T.pic]} /><div><b>${T.name}</b><span>${T.blurb}</span></div><div class="val">${n ? html`<b>${fmtTest(id, n.v, units)}</b><small>${n.date === today ? 'Today' : shortDate(n.date)}</small>` : html`<b class="todo">Measure</b>`}</div>${fresh ? html`<${Icon} n="check" size=${20} />` : html`<${Icon} n="next" size=${20} />`}</button></li>`; };

  function Today() {
    const D = usePlan(), { S, today, p, st, ready, pain, jump, make, units, link } = D, draft = J.draft.get('session'), [, poke] = useState(0), half = draft && draft.s && Date.now() - draft.at < 14 * 36e5;
    const meta = st.today || null, s = meta && make(meta), other = !meta && !st.doneToday && (st.catchUp || st.next), notes = E.review({ tests: S.tests, days: S.days, log: S.log, date: today, units, planned: st.planned, sleepGoal: p.sleepGoal || 8, start: p.start }).filter(n => n.tone !== 'flat').slice(0, 2);
    let head, list = null;
    if (st.over) head = html`<h2>12 weeks done</h2><p>${jump && jump.change ? `${E.len(jump.base.v, units)} to ${E.len(jump.now.v, units)}. ` : ''}${st.planned.done} of ${st.planned.due} sessions finished.</p><div class="row"><button class="btn main" onClick=${() => J.open('restart')}>Start the next 12 weeks</button><button class="btn" onClick=${() => J.go('progress')}>See what changed</button></div>`;
    else if (st.before) head = html`<h2>Starts ${nameDay(p.start, today)}</h2><p>Set your first marks before then.</p>`;
    else if (s && s.type === 'T') { head = html`<h2>Test day</h2><p>Week ${st.n} of 12. Warm up, then do these fresh. Two or more counts it as done.</p>${s.changes.map(c => html`<p class="changed"><${Icon} n="warn" size=${20} />${c}</p>`)}`; list = html`<ul class="list">${s.tests.map(id => html`<${TestRow} id=${id} S=${S} units=${units} today=${today} start=${E.addDays(today, -3)} />`)}</ul>`; }
    else if (s) { head = html`<h2>${s.name}</h2><p>Week ${st.n} of 12, ${P.phaseOf(st.n).name.toLowerCase()}. ${s.mins} minutes${s.contacts ? `, ${s.contacts} landings` : ''}.</p>${s.changes.map(c => html`<p class="changed"><${Icon} n="edit" size=${20} />${c}</p>`)}<div class="row"><button class="btn main big-b" onClick=${() => J.start(s)}><${Icon} n="play" fill=${true} />Start</button></div>`; list = html`<${SessionList} s=${s} />`; }
    else if (st.doneToday) { const nx = st.next; head = html`<h2>Done for today</h2><p>${st.doneToday.name} is finished.${nx ? ` Next is ${nx.name.toLowerCase()}, ${nameDay(nx.date, today).toLowerCase().replace(/^\w/, c => /today|tomorrow/i.test(nameDay(nx.date, today)) ? c : c.toUpperCase())}.` : ''}</p>`; }
    else { const o = other && make(other), late = st.catchUp === other; head = html`<h2>Rest day</h2><p>${other ? late ? `You missed ${other.name.toLowerCase()} on ${DAYS[E.dow(other.date)]}. There is still time to fit it in.` : `Next is ${other.name.toLowerCase()}, ${/tomorrow/i.test(nameDay(other.date, today)) ? 'tomorrow' : nameDay(other.date, today)}. Rest is when your legs get stronger.` : 'Nothing planned.'}</p>${other && other.type !== 'T' && html`<div class="row"><button class=${'btn' + (late ? ' main' : '')} onClick=${() => J.open('preview', { s: o })}>${late ? 'Do it today' : 'Train today anyway'}</button></div>`}`; }
    return html`<${Hero} S=${S} p=${p} jump=${jump} units=${units} today=${today} />
      <section class="band maple"><div class="in"><div class=${list ? 'work' : 'work solo'}><div class="work-head">
        ${half && html`<div class="resume"><span><b>Unfinished session</b><small>${draft.s.name}, ${many(Object.values(draft.done).reduce((a, b) => a + b, 0), 'set')} done</small></span><button class="btn main" onClick=${() => J.open('player', {})}>Resume</button><${Danger} cls="btn quiet" sure="Throw it away?" onDo=${() => { J.draft.set('session', null); poke(x => x + 1); }}>Discard</${Danger}></div>`}
        <${Ready} ready=${ready} pain=${pain} day=${S.days[today]} /><div class="work-now">${head}</div></div>${list && html`<div class="work-list">${list}</div>`}</div></div></section>
      <section class="band plain"><div class="in cols">
        ${st.week && html`<div><div class="head"><h2>This week</h2><button class="btn" onClick=${() => J.open('game')}><${Icon} n="ball" />Log a game</button></div><${WeekStrip} w=${st.week} S=${S} p=${p} today=${today} /></div>`}
        <div><div class="head"><h2>Your body, 7-day average</h2></div><${Vitals} S=${S} today=${today} p=${p} /></div>
        ${notes.length > 0 && html`<div class="wide-col"><div class="head"><h2>What the numbers say</h2><a class="btn" href="#coach">Ask the coach</a></div><div class="notes">${notes.map(n => html`<${Note} tone=${n.tone} title=${n.title}>${n.body}</${Note}>`)}</div></div>`}</div></section>`;
  }

  /* ---------- plan ---------- */
  function Plan() {
    const { S, today, p, st, link } = usePlan(), n = E.clamp(st.n, 1, 12), here = useRef(null), landings = E.sumDays(E.loadByDay(S.log), today, 7, 'contacts');
    return html`<section class="band maple tall"><div class="in"><h1>12 weeks, three phases</h1><p class="lead">${st.over ? 'You finished this block.' : st.before ? `Starts ${shortDate(p.start)}.` : `You are in week ${n}. ${st.planned.done} of ${st.planned.due} planned sessions done so far.`}</p>
        <ol class="planks" aria-label="Weeks">${st.weeks.map(w => { const all = w.sessions.length, done = w.sessions.filter(s => s.done).length; return html`<li class=${`p${w.phase.n}${w.n === st.n ? ' now' : ''}${done === all ? ' full' : done ? ' some' : ''}`}><a href=${`#plan`} onClick=${e => { e.preventDefault(); const el = document.getElementById('week-' + w.n); el && el.scrollIntoView({ behavior: 'smooth', block: 'center' }); }} aria-label=${`Week ${w.n}, ${done} of ${all} done${w.test ? ', test week' : ''}`}><i style=${`height:${done / all * 100}%`}></i><b>${w.n}</b>${w.test && html`<${Icon} n="test" size=${16} />`}</a></li>`; })}</ol>
        <p class="foot">Weeks 4, 8 and 12 are lighter and end with a test.${landings ? ` You did ${landings} landings in the last 7 days.` : ''}</p>
        ${link && html`<p class="changed"><${Icon} n="edit" size=${20} /><span><b>${link.title}.</b> ${link.why} Sessions carry one extra block for it.</span></p>`}</div></section>
      <section class="band plain"><div class="in">${P.PHASES.map(ph => html`<div class="phase"><div class="aside"><h2>${ph.name}</h2><p class="when">Weeks ${ph.weeks[0]} to ${ph.weeks[1]}</p><p>${ph.why}</p></div><ol class="weeks">${st.weeks.filter(w => w.phase.n === ph.n).map(w => html`<li id=${'week-' + w.n} class=${w.n === st.n ? 'now' : ''}><div><b>Week ${w.n}</b><span>${shortDate(w.start)} to ${shortDate(w.end)}</span>${w.easy ? html`<span>Lighter week</span>` : w.taper ? html`<span>Freshen up</span>` : ''}</div><div class=${'chips n' + w.sessions.length}>${w.sessions.map(s => html`<button class=${`chip ${s.done ? 'done' : s.missed ? 'missed' : ''}`} onClick=${() => J.peek(s)}><b>${s.name}</b><small>${s.done ? html`<${Icon} n="check" size=${16} />` : ''}${DAY[E.dow(s.date)]}${s.missed ? ', missed' : ''}</small></button>`)}</div></li>`)}</ol></div>`)}
        <div class="row"><a class="btn" href="#setup"><${Icon} n="gear" />Change days, kit or sports</a></div></div></section>`;
  }

  /* ---------- drills ---------- */
  const ORDER = ['rhythm', 'cut', 'sport', 'land', 'spring', 'power', 'approach', 'legs', 'back', 'calf', 'hold', 'core', 'mob', 'rec'];
  function Drills() {
    const S = useStore(), p = S.profile || {}, [show, setShow] = useState('feet'), [sport, setSport] = useState('mine'), [q, setQ] = useState(''), mine = p.sports || Object.keys(SPORTS), sets = { feet: ['rhythm', 'cut', 'sport'], jump: ['land', 'spring', 'power', 'approach'], strong: ['legs', 'back', 'calf', 'hold', 'core'], easy: ['mob', 'rec'] };
    const all = Object.values(EX).filter(e => e.group !== 'warm' && e.id !== 'react').map(e => pick(e.id, p.eq || 'none')), hit = q.trim().toLowerCase(), list = hit ? all.filter(e => `${e.name} ${e.how}`.toLowerCase().includes(hit)) : all.filter(e => sets[show].includes(e.group) && (!e.sport || (sport === 'mine' ? mine.includes(e.sport) : e.sport === sport)));
    const groups = ORDER.map(g => [g, list.filter(e => e.group === g)]).filter(x => x[1].length);
    return html`<section class="band maple tall"><div class="in"><h1>Drills</h1><div class="tools"><button class="tool" onClick=${() => J.open('drill', { id: 'react' })}><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M62 50H22M40 30L20 50L40 70" /></svg><span><b>Reaction caller</b><small>It shouts a move, you go</small></span></button><button class="tool" onClick=${() => J.open('drill', { id: 'r_icky' })}><svg viewBox="0 0 100 100" aria-hidden="true"><path d="M18 74V46M36 74V26M54 74V46M72 74V26M90 74V46" /></svg><span><b>Rhythm beat</b><small>Footprints light up in time</small></span></button></div></div></section>
      <section class="band plain"><div class="in"><div class="filters"><${Choice} small label="Show" options=${[['feet', 'Footwork'], ['jump', 'Jumps'], ['strong', 'Strength'], ['easy', 'Recovery']]} value=${hit ? null : show} onChange=${v => { setShow(v); setQ(''); }} />${show === 'feet' && !hit && html`<${Choice} small label="Sport" options=${[['mine', 'Mine'], ...Object.entries(SPORTS).map(([k, v]) => [k, v.short])]} value=${sport} onChange=${setSport} />`}<div class="field-row search"><label for="q">Search</label><div class="box-in"><input id="q" type="search" value=${q} onInput=${e => setQ(e.target.value)} placeholder="Shuffle, calf, landing" /></div></div></div>
        ${groups.length ? groups.map(([g, es]) => html`<h2 class="group">${GROUPS[g]}</h2><ul class="cards">${es.map(e => html`<li key=${e.id}><button onClick=${() => J.open('drill', { id: e.id })}><${Pic} ex=${e} ratio=${4 / 3} /><b>${e.name}</b><span>${e.sport ? SPORTS[e.sport].name : e.cues[0] || ''}</span></button></li>`)}</ul>`) : html`<p class="empty">Nothing matches “${q}”.</p>`}</div></section>`;
  }

  /* ---------- tests ---------- */
  function Tests() {
    const { S, today, p, st, units, jump } = usePlan(), core = ['jump', 'appr', 'shuttle', 'hop'], more = ['broad', 'ankle', 'rsi', 'hrr'], done = core.filter(id => S.tests.some(t => t.test === id)).length, nextT = st.weeks.find(w => w.test && w.end >= today);
    const row = id => { const T = TESTS[id], h = E.history(S.tests, id), n = h[h.length - 1], v = verdict(S.tests, id, units, p.start); return html`<li key=${id}><button onClick=${() => J.open('test', { id })}><div class="test-pic"><${Pic} ex=${EX[T.pic]} tile=${true} /></div><div class="test-t"><b>${T.name}</b><span>${T.blurb}</span>${v && html`<em class=${v.tone}><${Icon} n=${J.ui.TONE[v.tone][0]} size=${18} />${v.title}</em>`}</div><div class="val">${n ? html`<b>${fmtTest(id, n.v, units)}</b><small>${n.date === today ? 'Today' : shortDate(n.date)}</small>` : html`<b class="todo">Measure</b>`}</div></button></li>`; };
    return html`<section class="band wall-band"><div class="in tests-top"><h1>${done < 4 ? 'Set your marks' : 'Your marks'}</h1><p class="lead">${done < 4 ? `${done} of 4 main tests done. Do them fresh and warmed up, on one day or spread over a week.` : nextT ? `Next full test is the week of ${shortDate(nextT.start)}. Test your standing jump every week or two in between.` : 'Test again before you start the next block.'}</p><ul class="tests main-tests">${core.map(row)}</ul></div></section>
      <section class="band plain"><div class="in"><h2>More to measure</h2><ul class="tests">${more.map(row)}</ul></div></section>`;
  }

  J.views = { Welcome, Settings, Today, Plan, Drills, Tests, Checkin, Restart, usePlan, useToday, derive, PAIN_AT };
})(window);
