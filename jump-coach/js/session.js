/* Training: the session player, the reaction caller, the rhythm beat, and what gets written down at the end. */
(function (root) {
  'use strict';
  const J = root.JFC, { html, useState, useEffect, useRef } = root.htmPreact, E = J.engine, P = J.plan, { EX, pick, CALLS, SPORTS } = J.library;
  const { Icon, Sheet, Choice, Stepper, Scale, Mute, Silent, Danger, Note, beep, speak, buzz, wakeVoice, useAwake, useStore, clock, many } = J.ui, { Pic, Thumb } = J.figure;

  /* ---------- reaction caller ---------- */
  const ARROW = { left: 'M62 50H22M40 30L20 50L40 70', right: 'M38 50H78M60 30L80 50L60 70', up: 'M50 78V24M30 43L50 22L70 43', down: 'M50 22V76M30 57L50 78L70 57', jump: 'M26 52L50 28L74 52M26 76L50 52L74 76' };
  function Caller({ sport = 'any', on, gap = 2200 }) {
    const [c, set] = useState(null), last = useRef(null);
    useEffect(() => {
      if (!on) { set(null); return; } let t; const list = CALLS[sport] || CALLS.any;
      const go = () => { let n = list[Math.floor(Math.random() * list.length)]; if (n === last.current) n = list[Math.floor(Math.random() * list.length)]; last.current = n; set({ dir: n[0], text: n[1] }); beep(1100, 70, 0.18); speak(n[1]); t = setTimeout(() => { set(null); t = setTimeout(go, gap * (0.35 + Math.random() * 0.75)); }, Math.min(1100, gap * 0.55)); };
      t = setTimeout(go, 700); return () => { clearTimeout(t); root.speechSynthesis && speechSynthesis.cancel(); };
    }, [on, sport, gap]);
    return html`<div class=${'caller' + (c ? ' hot' : '')} role="status" aria-live="off">${c ? html`<svg viewBox="0 0 100 100" aria-hidden="true"><path d=${ARROW[c.dir]} /></svg><b>${c.text}</b>` : html`<p>${on ? 'Ready…' : 'Ready stance, middle of your space'}</p>`}</div>`;
  }

  /* ---------- rhythm beat ---------- */
  function useBeat(on, bpm) {
    const [b, set] = useState(null);
    useEffect(() => { if (!on) { set(null); return; } const gap = 60000 / bpm, t0 = performance.now() + 60; let n = 0, t; const hit = () => { set(n); beep(n % 3 === 0 ? 1320 : 990, 35, 0.12); n++; t = setTimeout(hit, Math.max(0, t0 + n * gap - performance.now())); }; t = setTimeout(hit, 60); return () => clearTimeout(t); }, [on, bpm]);
    return b;
  }
  const startBpm = level => ({ new: 110, some: 150, adv: 190 })[level] || 150;
  const Tempo = ({ bpm, set }) => html`<${Stepper} label="Tempo" hint="steps a minute" value=${bpm} onChange=${v => v && set(v)} step=${10} min=${60} max=${300} from=${150} />`;

  /* ---------- one timer for work, switching sides and rest ----------
     A run is a list of steps. Reaching the end of a set's last work step marks that set done. */
  function useRunner(onSet) {
    const [run, set] = useState(null), cb = useRef(onSet); cb.current = onSet; const now = J.ui.useTick(!!run && run.left == null, 100);
    const begin = steps => set(steps.length ? { steps, k: 0, end: performance.now() + steps[0].s * 1000 } : null);
    const step = run && run.steps[run.k], left = !run ? 0 : run.left != null ? run.left : Math.max(0, run.end - now), whole = Math.ceil(left / 1000 - 0.05);
    const next = () => { if (!run) return; const s = run.steps[run.k], n = run.steps[run.k + 1]; if (s.set) cb.current(); if (!n) { set(null); beep(1180, 260); buzz([120, 60, 120]); return; } beep(n.kind === 'work' ? 1180 : 720, n.kind === 'work' ? 260 : 160); buzz(n.kind === 'work' ? 120 : 60); set({ steps: run.steps, k: run.k + 1, end: performance.now() + n.s * 1000 }); };
    useEffect(() => { if (!run || run.left != null) return; const t = setTimeout(next, Math.max(0, run.end - performance.now())); return () => clearTimeout(t); }, [run]);
    useEffect(() => { if (run && run.left == null && whole > 0 && whole <= 3 && step.s > 5) beep(620, 70, 0.16); }, [whole, !!run]);
    return { run, step, left, whole, begin, next, stop: () => set(null), more: s => run && set({ ...run, end: run.end + s * 1000 }), pause: () => run && set(run.left != null ? { ...run, left: null, end: performance.now() + run.left } : { ...run, left: run.end - performance.now() }) };
  }
  function stepsFor(item, from) { // every remaining set of a timed exercise, so the phone can stay on the floor
    const e = pick(item.id, item.eq), sides = item.only ? [`${item.only === 'left' ? 'Left' : 'Right'} leg`] : e.sided ? ['Left side', 'Right side'] : ['Go'], out = [{ kind: 'ready', label: 'Get ready', s: 5 }];
    for (let n = from; n < item.sets; n++) { sides.forEach((label, i) => { if (i) out.push({ kind: 'switch', label: 'Switch sides', s: 4 }); out.push({ kind: 'work', label: item.sets > 1 && label === 'Go' ? `Set ${n + 1}` : label, s: item.secs, set: i === sides.length - 1 }); }); if (n < item.sets - 1 && item.rest) out.push({ kind: 'rest', label: 'Rest', s: item.rest }); }
    return out;
  }

  /* ---------- the player ---------- */
  const lastLift = (log, id) => { for (let i = log.length - 1; i >= 0; i--) { const x = (log[i].items || []).find(y => y.id === id && y.kg); if (x) return { ...x, date: log[i].date }; } return null; };
  const warmSteps = s => s.recovery || s.posture ? [] : (s.room ? EX.warm.room : EX.warm.steps).filter(x => !s.sore || !x[2] || (x[2] !== 'all' && x[2] !== s.sore)).filter(x => !(s.room && s.room.mode === 'quiet' && x[4] === '')).map(x => s.sore && x[3] ? [x[3], x[1]] : s.room && s.room.mode === 'quiet' && x[4] ? [x[4], x[1]] : x);
  const titleOf = s => s.name + (s.room ? ', at home' : '');
  const EFFORT = ['', 'Nothing', 'Very easy', 'Easy', 'Comfortable', 'Moderate', 'Working', 'Hard', 'Very hard', 'Nearly all out', 'Everything I had'];
  const fresh = s => ({ s, day: E.iso(), at: Date.now(), i: -1, done: {}, kg: {}, warm: [], rpe: null, mins: null, pain: null, note: '' });

  function Player({ session, onClose }) {
    const S = useStore(), saved = J.draft.get('session'), [d, setD] = useState(() => session ? fresh(session) : saved), ref = useRef(d), body = useRef(null); ref.current = d;
    const up = patch => { const n = { ...ref.current, ...patch }; ref.current = n; setD(n); J.draft.set('session', n); };
    const items = d.s.items, n = items.length, it = items[d.i], e = it && pick(it.id, it.eq), units = (S.profile || {}).units || 'in', level = (S.profile || {}).level, doneSets = d.done[d.i] || 0, all = it && doneSets >= it.sets;
    const mark = () => { const c = ref.current; up({ done: { ...c.done, [c.i]: Math.min(items[c.i].sets, (c.done[c.i] || 0) + 1) } }); };
    const R = useRunner(mark), [bpm, setBpm] = useState(startBpm(level)), working = !!R.run && R.step.kind === 'work' && R.run.left == null;
    const sports = d.s.sports || (S.profile || {}).sports || [], react = it && it.id === 'react', rhythm = it && EX[it.id].group === 'rhythm', beat = useBeat(!!rhythm && working, bpm);
    useEffect(() => { J.draft.set('session', ref.current); }, []); useAwake(true);
    const go = i => { R.stop(); up({ i }); const b = document.querySelector('dialog[open] .sheet-body'); if (b) b.scrollTop = 0; };
    const setDone = () => { mark(); const left = it.sets - (doneSets + 1); if (left > 0 && it.rest) R.begin([{ kind: 'rest', label: 'Rest', s: it.rest }]); else R.stop(); beep(1040, 90); buzz(20); };
    const kg = d.kg[d.i], last = it && e.loaded ? lastLift(S.log, it.id) : null, setKg = v => up({ kg: { ...d.kg, [d.i]: v == null ? null : E.round(E.toKg(v, units), 2) } });
    const mins = d.mins ?? E.clamp(Math.round((Date.now() - d.at) / 60000), 5, 150);
    const finish = () => {
      const did = items.map((x, i) => ({ id: x.id, sets: d.done[i] || 0, ...(x.reps ? { reps: x.reps } : {}), ...(d.kg[i] ? { kg: d.kg[i] } : {}) })).filter(x => x.sets);
      J.store.saveLog({ kind: 'train', date: d.day, key: d.s.recovery ? null : d.s.key || null, title: titleOf(d.s), rpe: d.rpe, mins, pain: d.pain ?? 0, note: d.note.trim(), contacts: P.contactsOf(items.map((x, i) => ({ ...x, sets: d.done[i] || 0 }))), items: did });
      J.draft.set('session', null); J.toast(`Saved. ${many(did.length, 'exercise')}, ${mins} minutes.`); onClose();
    };
    const bar = html`<div class="bar" role="img" aria-label=${d.i < 0 ? 'Warm-up' : d.i < n ? `Exercise ${d.i + 1} of ${n}` : 'Finishing up'}>${[-1, ...items.map((_, i) => i)].map(i => html`<i class=${i < d.i ? 'full' : i === d.i ? 'now' : ''}></i>`)}</div>`;

    if (d.i < 0) { const W = d.s.room ? { ...EX.warm, fig: EX.easy.fig, how: 'March on the spot, then get gradually quicker.' } : EX.warm, steps = warmSteps(d.s); return html`<${Sheet} title=${d.s.name} full onClose=${onClose} sticky foot=${html`<${Mute} /><button class="btn main" onClick=${() => go(0)}>${steps.length ? 'Warm, let’s go' : 'Start'}</button>`}>${bar}
      ${(d.s.changes || []).map(c => html`<p class="changed"><${Icon} n="edit" size=${20} />${c}</p>`)}
      ${steps.length > 0 ? html`<div class="play-top"><${Pic} ex=${W} play=${true} /><div><h3 class="ex-name">Warm-up</h3><p class="rx">${d.s.warm || 7} minutes, easy to quick</p>${d.s.room && html`<p class="changed"><${Icon} n="warn" size=${20} />Clear the floor, no loose rug, and shoes or bare feet.</p>`}</div></div><ul class="warm">${steps.map(([t, dose], i) => html`<li><label><input type="checkbox" checked=${d.warm.includes(i)} onChange=${() => up({ warm: d.warm.includes(i) ? d.warm.filter(x => x !== i) : [...d.warm, i] })} /><span>${t}</span><b>${dose}</b></label></li>`)}</ul>` : html`<ul class="list plain">${items.map(x => html`<li><${Thumb} ex=${pick(x.id, x.eq)} /><div><b>${pick(x.id, x.eq).name}</b><span>${P.rx(x)}</span></div></li>`)}</ul>`}
      <${Silent} />
    </${Sheet}>`; }

    if (d.i >= n) return html`<${Sheet} title="How did that go?" full onClose=${onClose} sticky foot=${html`<button class="btn" onClick=${() => go(n - 1)}>Back</button><button class="btn main" disabled=${d.rpe == null} onClick=${finish}>Save session</button>`}>${bar}<div class="form narrow">
      <${Scale} label="Effort, overall" value=${d.rpe} min=${1} onChange=${v => up({ rpe: v })} ends=${['Nothing', 'Everything']} says=${v => EFFORT[v]} />
      <${Stepper} label="Minutes" hint="warm-up included" value=${mins} onChange=${v => v && up({ mins: v })} step=${5} min=${5} max=${180} from=${mins} />
      <${Scale} label="Worst pain during it" value=${d.pain} onChange=${v => up({ pain: v })} ends=${['None', 'Worst']} />
      ${d.pain > 5 && html`<${Note} tone="stop" title="That is past the line">Skip jumping until it is back under control. If a joint is swollen, locks or gives way, get it checked.</${Note}>`}
      <div class="field-row"><label for="s-note">Note<small>optional</small></label><textarea id="s-note" rows="3" maxlength="600" value=${d.note} onInput=${x => up({ note: x.target.value })}></textarea></div>
      ${d.rpe == null && html`<p class="foot">Set your effort to save. Effort times minutes is how the coach adds up training.</p>`}</div></${Sheet}>`;

    const t = R.run, timed = !!it.secs, w = kg == null ? null : E.round(E.fromKg(kg, units), units === 'in' ? 0 : 1);
    return html`<${Sheet} title=${d.s.name} full onClose=${onClose} sticky foot=${html`<button class="btn" onClick=${() => go(d.i - 1)}>Back</button>${t && t.left == null && R.step.kind === 'rest' && !timed ? html`<button class="btn" onClick=${R.next}>Skip rest</button>` : ''}<button class=${'btn' + (all ? ' main' : '')} onClick=${() => go(d.i + 1)}>${d.i === n - 1 ? 'Finish' : all ? 'Next' : 'Skip to next'}</button>`}>${bar}
      <div class="play-top">
        ${react ? html`<${Caller} sport=${sports[d.i % Math.max(1, sports.length)] || 'any'} on=${working} />` : html`<${Pic} ex=${e} play=${!t || R.step.kind !== 'rest'} beat=${rhythm && working ? beat ?? 0 : null} bpm=${bpm} />`}
        <div class="play-side"><h3 class="ex-name">${e.name}</h3><p class="rx">${P.rx(it)}${it.rpe ? html`<small>${P.left(it.rpe)}</small>` : ''}</p>
          ${it.note && html`<p class="changed"><${Icon} n="edit" size=${20} />${it.note}</p>`}
          <ul class="cues">${e.cues.map(c => html`<li>${c}</li>`)}</ul>
          ${e.feet && html`<p class="foot">Orange is your left foot, white is your right.</p>`}</div></div>
      <div class=${'timer' + (t ? ' ' + R.step.kind : '')}>
        ${t ? html`<div class="count-big"><span>${R.step.label}</span><b role="timer">${R.whole >= 60 ? clock(R.whole) : R.whole}</b><div class="row"><button class="btn" onClick=${R.pause}>${t.left != null ? 'Resume' : 'Pause'}</button>${R.step.kind === 'rest' ? html`<button class="btn" onClick=${() => R.more(15)}>+15 s</button>` : html`<button class="btn" onClick=${R.next}>Skip</button>`}</div></div>` : ''}
        <div class="sets">${Array.from({ length: it.sets }, (_, i) => html`<button class=${'set' + (i < doneSets ? ' done' : i === doneSets ? ' next' : '')} aria-pressed=${i < doneSets} onClick=${() => up({ done: { ...d.done, [d.i]: i < doneSets ? i : i + 1 } })} aria-label=${`${it.rounds ? 'Round' : 'Set'} ${i + 1}${i < doneSets ? ', done' : ''}`}>${i < doneSets ? html`<${Icon} n="check" />` : i + 1}</button>`)}</div>
        ${!all && !(t && R.step.kind !== 'rest') && (timed ? !t && html`<button class="btn main big-b" onClick=${() => { if (react) wakeVoice(); R.begin(stepsFor(it, doneSets)); }}>${doneSets ? 'Carry on' : 'Start the timer'}</button>` : html`<button class="btn main big-b" onClick=${setDone}>${it.rounds ? 'Round' : 'Set'} ${doneSets + 1} done</button>`)}
        ${all && html`<p class="all-done"><${Icon} n="check" />All ${it.sets === 1 ? '' : it.sets + ' '}done</p>`}
      </div>
      ${e.loaded && html`<div class="weight"><${Stepper} label="Weight" hint=${last ? `last time ${E.kgText(last.kg, units)}. If you had reps to spare, go up a little` : 'the most you can do with good form'} value=${w} onChange=${setKg} step=${units === 'in' ? 5 : 2.5} min=${0} max=${900} from=${last ? E.round(E.fromKg(last.kg, units), units === 'in' ? 0 : 1) : units === 'in' ? 25 : 10} unit=${units === 'in' ? 'lb' : 'kg'} digits=${1} /></div>`}
      ${rhythm && html`<${Tempo} bpm=${bpm} set=${setBpm} />`}
      <details class="more"><summary>How to do it</summary><p>${e.how}</p>${e.miss && html`<p><b>Common mistake:</b> ${e.miss}</p>`}<p><b>Why it is here:</b> ${e.why}</p></details>
      <div class="row end"><${Mute} />${items[d.i + 1] && html`<p class="foot">Next: ${pick(items[d.i + 1].id, items[d.i + 1].eq).name}</p>`}</div>
    </${Sheet}>`;
  }

  /* ---------- looking at a session before starting it ---------- */
  function SessionList({ s, limit }) {
    const items = limit ? s.items.slice(0, limit) : s.items;
    return html`<ol class="list">${items.map((x, i) => { const e = pick(x.id, x.eq); return html`<li key=${x.id + i}><button onClick=${() => J.open('drill', { id: x.id, eq: x.eq, back: J.sheet() })}><${Thumb} ex=${e} /><div><b>${e.name}</b><span>${P.rx(x)}</span>${x.note && html`<small>${x.note}</small>`}</div><${Icon} n="next" size=${20} /></button></li>`; })}</ol>`;
  }
  // `meta` is a planned session, worked out here so it follows the living room switch. `s` is one that is already settled.
  function Preview({ s: given, meta, now, onClose }) {
    const D = J.views.usePlan(), s = meta ? (now ? D.make : D.plain)(meta) : given;
    return html`<${Sheet} title=${s.name} wide onClose=${onClose} foot=${html`<span class="foot">${s.mins} minutes${s.contacts ? `, ${s.contacts} landings` : ''}</span><button class="btn main" onClick=${() => J.start(s)}>Start</button>`}>
      ${s.date && html`<p class="lead">${J.ui.nameDay(s.date, E.iso())}, week ${s.week}</p>`}${meta && html`<${J.indoors.Where} p=${D.p} />`}${(s.changes || []).map(c => html`<p class="changed"><${Icon} n="edit" size=${20} />${c}</p>`)}<${SessionList} s=${s} /></${Sheet}>`;
  }

  /* ---------- one drill on its own ---------- */
  function Drill({ id, eq, onClose }) {
    const S = useStore(), p = S.profile || {}, e = pick(id, eq || p.eq || 'none'), [on, run] = useState(false), [bpm, setBpm] = useState(startBpm(p.level)), [sport, setSport] = useState((p.sports || [])[0] || 'any'), [gap, setGap] = useState(2200), [secs, setSecs] = useState(20), rhythm = e.group === 'rhythm', react = id === 'react', beat = useBeat(rhythm && on, bpm);
    const R = useRunner(() => {}), live = react && R.run && R.step.kind === 'work' && R.run.left == null; useAwake(!!R.run || on);
    return html`<${Sheet} title=${e.name} wide onClose=${onClose} foot=${react ? html`<${Mute} />${R.run ? html`<button class="btn" onClick=${R.stop}>Stop</button>` : html`<button class="btn main" onClick=${() => { wakeVoice(); R.begin([{ kind: 'ready', label: 'Get ready', s: 3 }, { kind: 'work', label: 'Go', s: secs }]); }}>Start ${secs} seconds</button>`}` : rhythm ? html`<${Mute} /><button class=${'btn' + (on ? '' : ' main')} onClick=${() => run(!on)}>${on ? 'Stop the beat' : 'Start the beat'}</button>` : null}>
      <div class="drill-top">${react ? html`<${Caller} sport=${sport} on=${live} gap=${gap} />` : html`<${Pic} ex=${e} play=${true} beat=${rhythm && on ? beat ?? 0 : null} bpm=${bpm} />`}
      <div>${react && R.run && html`<p class="rx">${R.step.label}: ${R.whole}</p>`}<p class="lead">${e.how}</p><ul class="cues">${e.cues.map(c => html`<li>${c}</li>`)}</ul>${e.feet && html`<p class="foot">Orange is your left foot, white is your right.</p>`}</div></div>
      ${rhythm && html`<${Tempo} bpm=${bpm} set=${setBpm} />`}${rhythm && html`<${Silent} />`}
      ${react && html`<div class="form"><${Choice} small label="Calls for" options=${[...Object.entries(SPORTS).map(([k, v]) => [k, v.name]), ['any', 'Plain directions']]} value=${sport} onChange=${setSport} /><${Choice} small label="Speed" options=${[[3000, 'Easy'], [2200, 'Game'], [1500, 'Fast']]} value=${gap} onChange=${setGap} /><${Choice} small label="Length" options=${[[15, '15 s'], [20, '20 s'], [30, '30 s'], [45, '45 s']]} value=${secs} onChange=${setSecs} />${!root.speechSynthesis && html`<p class="foot">This browser can’t speak the calls. Prop the phone where you can see the arrows.</p>`}<${Silent} /></div>`}
      ${e.miss && html`<p class="fact"><b>Common mistake</b>${e.miss}</p>`}<p class="fact"><b>Why do it</b>${e.why}</p>
    </${Sheet}>`;
  }

  /* ---------- a game or practice ---------- */
  function Game({ onClose, date }) {
    const S = useStore(), p = S.profile || {}, today = E.iso(), [g, set] = useState({ sport: (p.sports || ['bball'])[0], what: 'game', mins: 60, rpe: null, pain: null, date: date || today }), up = x => set({ ...g, ...x });
    return html`<${Sheet} title="Log a game or practice" onClose=${onClose} foot=${html`<span></span><button class="btn main" disabled=${g.rpe == null} onClick=${() => { J.store.saveLog({ kind: 'play', ...g, pain: g.pain ?? 0 }); J.toast('Saved. It counts toward this week’s load.'); onClose(); }}>Save</button>`}><div class="form">
      ${(p.sports || []).length > 1 && html`<${Choice} small label="Sport" options=${p.sports.map(s => [s, SPORTS[s].name])} value=${g.sport} onChange=${v => up({ sport: v })} />`}
      <${Choice} small label="What was it?" options=${[['game', 'Game'], ['practice', 'Practice']]} value=${g.what} onChange=${v => up({ what: v })} />
      <${Stepper} label="Minutes on your feet" value=${g.mins} onChange=${v => v && up({ mins: v })} step=${5} min=${5} max=${300} from=${60} />
      <${Scale} label="Effort, overall" value=${g.rpe} min=${1} onChange=${v => up({ rpe: v })} ends=${['Nothing', 'Everything']} says=${v => EFFORT[v]} />
      <${Scale} label="Worst pain during it" value=${g.pain} onChange=${v => up({ pain: v })} ends=${['None', 'Worst']} />
      <div class="field-row"><label for="g-date">Date</label><div class="box-in"><input id="g-date" type="date" max=${today} value=${g.date} onInput=${e => e.target.value && up({ date: e.target.value })} /></div></div></div></${Sheet}>`;
  }

  J.session = { Player, Preview, SessionList, Drill, Game, Caller, useBeat, EFFORT, stepsFor, lastLift, warmSteps };
})(window);
