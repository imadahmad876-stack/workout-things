/* Taking a measurement: film it, touch a wall, time it or type it in. Clips are read on this device and never uploaded. */
(function (root) {
  'use strict';
  const J = root.JFC, { html, useState, useEffect, useRef } = root.htmPreact, E = J.engine, { TESTS, EX } = J.library, { Icon, Choice, Field, Danger, Note, beep, buzz, shortDate, useStore, useId, many } = J.ui;

  const UNIT = {
    len: { fmt: (v, u) => E.len(v, u), kind: 'jump' }, dist: { fmt: (v, u) => E.len(v, u, 'dist'), kind: 'dist' }, small: { fmt: (v, u) => E.len(v, u, 'small'), kind: 'small' },
    s: { fmt: v => `${v.toFixed(2)} s` }, rsi: { fmt: v => v.toFixed(2) }, bpm: { fmt: v => `${Math.round(v)} beats` },
  };
  const fmtTest = (id, v, units) => v == null ? '–' : UNIT[TESTS[id].unit].fmt(v, units);
  const methodName = { video: 'Film it', wall: 'Touch a wall', manual: 'Type it in', watch: 'Time it' };

  // Lengths in the units people measure in: feet and inches for tall things, inches or centimetres for the rest.
  function LenInput({ label, hint, value, onChange, units, kind = 'jump', error, id }) {
    const auto = useId('l'), i = id || auto, tall = units === 'in' && (kind === 'reach' || kind === 'dist');
    const parts = cm => { if (cm == null) return ['', '']; const n = E.round(cm / E.IN, 1); let ft = Math.floor(n / 12), inch = E.round(n - ft * 12, 1); if (inch >= 12) { ft++; inch = 0; } return [String(ft), String(inch)]; };
    const [txt, setTxt] = useState(tall ? parts(value) : [value == null ? '' : String(E.round(units === 'in' ? value / E.IN : value, 1))]), last = useRef(value);
    if (value !== last.current) { last.current = value; const now = tall ? parts(value) : [value == null ? '' : String(E.round(units === 'in' ? value / E.IN : value, 1))]; setTimeout(() => setTxt(now), 0); }
    const num = s => { const v = parseFloat(String(s).replace(',', '.')); return isFinite(v) ? v : null; };
    const type = (n, s) => { const t = [...txt]; t[n] = s; setTxt(t); let cm = null; if (tall) { const a = num(t[0]), b = num(t[1]); if (a != null || b != null) cm = ((a || 0) * 12 + (b || 0)) * E.IN; } else { const a = num(t[0]); if (a != null) cm = units === 'in' ? a * E.IN : a; } last.current = cm; onChange(cm); };
    return html`<div class=${'field-row' + (error ? ' bad' : '')}><label for=${i}>${label}${hint && html`<small>${hint}</small>`}</label>
      <div class="len-in">${tall
        ? html`<div class="box-in"><input id=${i} inputmode="numeric" autocomplete="off" value=${txt[0]} onInput=${e => type(0, e.target.value)} aria-label=${`${label}, feet`} /><span class="unit">ft</span></div><div class="box-in"><input id=${i + '-in'} inputmode="decimal" autocomplete="off" value=${txt[1]} onInput=${e => type(1, e.target.value)} aria-label=${`${label}, inches`} /><span class="unit">in</span></div>`
        : html`<div class="box-in"><input id=${i} inputmode="decimal" autocomplete="off" value=${txt[0]} onInput=${e => type(0, e.target.value)} /><span class="unit">${units === 'in' ? 'in' : 'cm'}</span></div>`}</div>
      ${error && html`<p class="err">${error}</p>`}</div>`;
  }

  /* ---------- slow-motion analyser ---------- */
  const MARKS = { air: ['Feet leave the floor', 'Feet touch down'], rsi: ['First touch', 'Feet leave', 'Land again'], time: ['First move', 'Cross the finish'] };
  function read(kind, m, fps, real) {
    if (m.some(x => x == null)) return null; for (let i = 1; i < m.length; i++) if (m[i] <= m[i - 1]) return { bad: 'Those marks are out of order. Set them again from first to last.' };
    const f = real ? 30 : fps; // a clip that already runs at full speed needs no stretching undone
    if (kind === 'air') { const r = E.slowmo(m[1] - m[0], f); return r.ok ? { v: r.cm, big: r.cm, sub: `${r.t.toFixed(3)} s in the air` } : { bad: `That works out to ${r.t.toFixed(2)} s in the air, which is ${r.t > 1 ? 'more than anyone manages' : 'too short to be a jump'}. Check the marks${real ? '' : ' and the filming speed'}.` }; }
    if (kind === 'time') { const r = E.slowmo(m[1] - m[0], f, 12); return r.t > 1 ? { v: E.round(r.t, 2), sub: `${r.t.toFixed(2)} s` } : { bad: 'That is under a second. Check the marks.' }; }
    const air = E.slowmo(m[2] - m[1], f), c = (m[1] - m[0]) / air.factor; if (!air.ok || c < 0.08 || c > 0.9) return { bad: 'Those three moments don’t fit a bounce. Check the marks and the filming speed.' };
    return { v: E.round(E.rsi(air.cm, c), 2), sub: `${Math.round(c * 1000)} ms on the floor, ${E.round(air.cm)} cm up` };
  }
  function Clip({ kind, onUse, units, n }) {
    const v = useRef(null), names = MARKS[kind], [url, setUrl] = useState(null), [marks, setMarks] = useState(names.map(() => null)), [fps, setFps] = useState(J.draft.get('fps') || 240), [info, setInfo] = useState({ fps: 30, dur: 0, ready: false }), [t, setT] = useState(0), [err, setErr] = useState(''), [added, setAdded] = useState(false), hold = useRef(0), want = useRef(null), told = useRef(null);
    useEffect(() => () => { url && URL.revokeObjectURL(url); }, [url]); useEffect(() => () => clearInterval(hold.current), []);
    const open = e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; setErr(''); setMarks(names.map(() => null)); setInfo({ fps: 30, dur: 0, ready: false }); setT(0); setAdded(false); told.current = E.clipRate(f).catch(() => null); setUrl(URL.createObjectURL(f)); };
    // Phone clips say how many frames a second they have. For other files, watch a moment of playback and work it out. A screen
    // shows about 60 a second, so fast files get a second look at a crawl, where every frame is shown.
    const RATES = [24, 25, 30, 50, 60, 120, 240], usual = x => RATES.reduce((b, r) => Math.abs(Math.log(x / r)) < Math.abs(Math.log(x / b)) ? r : b, 30);
    const watch = (el, speed, ms, most) => new Promise(done => {
      const at = []; let turn = 0, timer;
      const end = () => { clearTimeout(timer); el.removeEventListener('ended', end); done(at); };
      const late = () => { if (at.length < 8 && ++turn < 4) timer = setTimeout(late, ms); else end(); }; // a busy phone gets longer
      const see = (_, m) => { at.push(m.mediaTime); if (at.length < most) el.requestVideoFrameCallback(see); else end(); };
      timer = setTimeout(late, ms); el.addEventListener('ended', end); el.requestVideoFrameCallback(see);
      el.muted = true; el.playbackRate = speed; Promise.resolve(el.play()).catch(end);
    });
    // A dropped frame only ever makes a gap longer, so the shortest gaps tell the truth. The very shortest may be a stray.
    const guess = at => { const gaps = at.slice(1).map((x, i) => x - at[i]).filter(g => g > 0.0005).sort((a, b) => a - b); if (gaps.length < 4) return null; const g = gaps[gaps.length > 7 ? 1 : 0]; return usual(1 / g); };
    const ready = async () => {
      const el = v.current; if (!el || info.ready || el.dataset.seen) return; el.dataset.seen = '1'; let rate = await told.current;
      if (!rate && el.requestVideoFrameCallback) { try { rate = guess(await watch(el, 0.5, 900, 14)) || 30; if (rate >= 50) { el.pause(); rate = guess(await watch(el, 0.1, 1400, 26)) || rate; } } catch (e) { /* keep the usual 30 */ } el.pause(); el.playbackRate = 1; }
      const cur = v.current; if (!cur) return; rate = rate || 30; setInfo({ fps: rate, dur: cur.duration, ready: true }); if (rate > 50) setFps(usual(rate)); jump(0.5 / rate);
    };
    const jump = x => { const el = v.current; if (!el) return; x = E.clamp(x, 0, Math.max(0, (el.duration || 0) - 0.001)); setT(x); if (el.seeking) { want.current = x; return; } el.currentTime = x; };
    const seeked = () => { if (want.current != null) { const x = want.current; want.current = null; v.current.currentTime = x; } };
    const by = k => { const el = v.current, f = info.fps, now = want.current ?? el.currentTime; jump((Math.round(now * f - 0.5) + k + 0.5) / f); };
    const press = k => ({ onPointerDown: e => { e.preventDefault(); by(k); clearInterval(hold.current); const t0 = setTimeout(() => { hold.current = setInterval(() => by(k), 90); }, 350); hold.current = t0; }, onPointerUp: () => { clearTimeout(hold.current); clearInterval(hold.current); }, onPointerLeave: () => { clearTimeout(hold.current); clearInterval(hold.current); }, onKeyDown: e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); by(k); } } });
    const real = info.fps > 50, r = read(kind, marks, fps, real), next = marks.findIndex(m => m == null);
    const set = i => { const m = [...marks]; m[i] = v.current.currentTime; setMarks(m); buzz(15); };
    if (!url) return html`<div class="clip-empty"><ul class="tips"><li>Film in slow motion, ${kind === 'time' ? 'from the side, with the whole course in view' : 'phone on the floor, side on, feet in view'}. 240 frames a second is best.</li><li>${kind === 'air' ? 'Land the way you left: straight legs, toes first. Tucking your knees adds fake height.' : kind === 'rsi' ? 'You need three moments: first touch, leaving the floor, landing again.' : 'You need two moments: your first move and crossing the line.'}</li></ul>
      <label class="btn main wide-b"><${Icon} n="video" />${n ? 'Choose the next clip' : 'Choose a clip'}<input class="sr" type="file" accept="video/*" onChange=${open} /></label><p class="foot">The clip stays on your device. It is never uploaded.</p></div>`;
    return html`<div class="clip">
      ${err ? html`<${Note} tone="watch" title="This browser can’t open that clip">${err}</${Note}>` : html`<div class="screen"><video ref=${v} src=${url} muted playsinline preload="auto" onLoadedData=${ready} onSeeked=${seeked} onTimeUpdate=${() => info.ready && !v.current.seeking && setT(v.current.currentTime)} onError=${() => setErr('Try it on the phone that filmed it, or save the clip as MP4 first.')}></video>${!info.ready && html`<p class="over">Reading the clip…</p>`}</div>`}
      ${info.ready && html`<div class="scrub"><input type="range" min="0" max=${info.dur} step=${1 / info.fps} value=${t} onInput=${e => jump((Math.floor(+e.target.value * info.fps + 0.001) + 0.5) / info.fps)} aria-label="Move through the clip" style=${`--p:${info.dur ? t / info.dur * 100 : 0}%`} />
        <div class="frames"><button class="btn" ...${press(-10)} aria-label="Back 10 frames">−10</button><button class="btn" ...${press(-1)} aria-label="Back one frame">−1</button><output>${t.toFixed(3)} s</output><button class="btn" ...${press(1)} aria-label="Forward one frame">+1</button><button class="btn" ...${press(10)} aria-label="Forward 10 frames">+10</button></div></div>
        <div class="marks">${names.map((name, i) => html`<button class=${'mark-b' + (marks[i] != null ? ' marked' : i === next ? ' next' : '')} onClick=${() => set(i)}><b>${name}</b><small>${marks[i] != null ? `${marks[i].toFixed(3)} s. Tap to move it here` : 'Find the frame, then tap here'}</small></button>`)}</div>
        ${real ? html`<p class="foot">This clip runs at ${Math.round(info.fps)} frames a second.</p>` : html`<${Choice} small label="Filmed at" hint="frames a second" options=${[[240, '240'], [120, '120'], [60, '60'], [30, '30, no slow motion']]} value=${fps} onChange=${x => { setFps(x); J.draft.set('fps', x); }} />`}
        ${r && (r.bad ? html`<${Note} tone="watch" title="Check the marks">${r.bad}</${Note}>` : html`<div class="reading"><strong>${kind === 'air' ? E.len(r.v, units) : kind === 'time' ? `${r.v.toFixed(2)} s` : r.v.toFixed(2)}</strong><span>${r.sub}</span></div>`)}`}
      ${added && marks.every(m => m == null) && html`<p class="changed"><${Icon} n="check" size=${20} />Added. If this clip has another one, find it and mark it the same way.</p>`}
      <div class="row">${r && !r.bad && html`<button class="btn main" onClick=${() => { onUse(r.v, fps); setMarks(names.map(() => null)); setAdded(true); }}>Use this one</button>`}<label class="btn">Different clip<input class="sr" type="file" accept="video/*" onChange=${open} /></label></div>
    </div>`;
  }

  /* ---------- stopwatch, pulse and recovery timer ---------- */
  function Watch({ onUse }) {
    const [t0, start] = useState(null), [end, stop] = useState(null); J.ui.useTick(t0 != null && end == null, 50); const now = t0 == null ? 0 : ((end ?? performance.now()) - t0) / 1000;
    const tap = e => { e.preventDefault(); if (t0 == null) { start(performance.now()); beep(1200, 60); } else if (end == null) { stop(performance.now()); beep(700, 120); buzz(30); } };
    return html`<div class="watch"><button class=${'dial' + (t0 != null && end == null ? ' on' : '')} onPointerDown=${tap} onKeyDown=${e => (e.key === ' ' || e.key === 'Enter') && tap(e)} disabled=${end != null}><b>${now.toFixed(2)}</b><span>${t0 == null ? 'Tap on the first move' : end == null ? 'Tap at the finish' : 'seconds'}</span></button>
      ${end != null && html`<div class="row"><button class="btn main" onClick=${() => { onUse(E.round(now, 2)); start(null); stop(null); }}>Use ${now.toFixed(2)} s</button><button class="btn" onClick=${() => { start(null); stop(null); }}>Again</button></div>`}
      <p class="foot">Ask someone to time you. Hand timing reads about 0.2 s fast against timing gates, so compare it with yourself, not with combine results.</p></div>`;
  }
  function Pulse({ onUse }) {
    const [taps, set] = useState([]), gaps = taps.slice(1).map((t, i) => t - taps[i]), bpm = gaps.length >= 5 ? Math.round(60000 / E.mean(gaps.slice(-12))) : null;
    const tap = e => { e.preventDefault(); const t = performance.now(); set(taps.length && t - taps[taps.length - 1] > 2500 ? [t] : [...taps, t]); buzz(10); };
    return html`<div class="pulse"><button class="btn tap" onPointerDown=${tap} onKeyDown=${e => (e.key === ' ' || e.key === 'Enter') && tap(e)}><${Icon} n="heart" />${bpm ? `${bpm} bpm` : taps.length ? `Keep tapping (${taps.length})` : 'No watch? Tap here on every beat'}</button>${bpm && html`<button class="btn main" onClick=${() => { onUse(bpm, taps[0]); set([]); }}>Use ${bpm}</button>`}</div>`;
  }
  function Recovery({ onUse }) {
    const [a, setA] = useState(''), [b, setB] = useState(''), [t0, go] = useState(null), rung = useRef(false); J.ui.useTick(t0 != null, 200);
    const left = t0 == null ? 60 : Math.max(0, 60 - (performance.now() - t0) / 1000), over = t0 != null && left <= 0; J.ui.useAwake(t0 != null && !over); if (over && !rung.current) { rung.current = true; beep(980, 500); buzz([200, 80, 200]); }
    const A = parseFloat(a), B = parseFloat(b), ok = A > 90 && A < 230 && B > 40 && B < A;
    return html`<div class="recovery"><${Field} label="Heart rate when you stop" value=${a} onInput=${setA} unit="bpm" mode="numeric" />${!a && html`<${Pulse} onUse=${(v, since) => { setA(String(v)); if (t0 == null) go(since); }} />`}
      <div class=${'count' + (over ? ' over' : '')}><b>${over ? 'Now' : Math.ceil(left)}</b><span>${t0 == null ? 'seconds of standing still' : over ? 'Read your heart rate' : 'Stand still and breathe'}</span>${(t0 == null || over) && html`<button class="btn" onClick=${() => { rung.current = false; go(performance.now()); }}>${t0 == null ? 'Start 60 seconds' : 'Restart'}</button>`}</div>
      <${Field} label="Heart rate after one minute" value=${b} onInput=${setB} unit="bpm" mode="numeric" />${over && !b && html`<${Pulse} onUse=${v => setB(String(v))} />`}
      ${ok && html`<div class="reading"><strong>${Math.round(A - B)} beats</strong><span>dropped in one minute</span></div><button class="btn main wide-b" onClick=${() => onUse(Math.round(A - B))}>Use ${Math.round(A - B)}</button>`}</div>`;
  }

  /* ---------- the sheet that records one test ---------- */
  function Recorder({ id, onClose }) {
    const S = useStore(), T = TESTS[id], p = S.profile || {}, units = p.units || 'in', today = E.iso(), key = 'test.' + id, saved = J.draft.get(key), past = E.history(S.tests, id), lastM = past.length ? past[past.length - 1].method : null;
    const [d, setD] = useState(saved && saved.day === today ? saved : { day: today, date: today, method: T.methods ? (T.methods.includes(lastM) ? lastM : T.methods[0]) : 'manual', trials: [], left: [], right: [], fps: 240 }), [cur, setCur] = useState(null), [side, setSide] = useState('left'), [done, setDone] = useState(null), [err, setErr] = useState('');
    const up = patch => { const n = { ...d, ...patch }; setD(n); J.draft.set(key, n); }, list = T.sided ? d[side] : d.trials, U = UNIT[T.unit];
    const add = (v, fps) => { if (v == null || !isFinite(v) || v <= 0) { setErr('Enter a number first.'); return; }
      const lim = { len: [8, 140], dist: [40, 420], small: [0.5, 30], s: [3, 12], rsi: [0.2, 5], bpm: [3, 110] }[T.unit];
      if (v < lim[0] || v > lim[1]) { setErr(`${U.fmt(v, units)} looks off for this test. Check the number and the units.`); return; }
      setErr(''); setCur(null); up({ [T.sided ? side : 'trials']: [...list, E.round(v, T.unit === 's' || T.unit === 'rsi' ? 2 : 1)], ...(fps ? { fps } : {}) }); beep(1040, 80); };
    const drop = i => up({ [T.sided ? side : 'trials']: list.filter((_, j) => j !== i) });
    const count = T.sided ? Math.min(d.left.length, d.right.length) : d.trials.length, canSave = count > 0;
    const save = () => {
      const rec = { test: id, date: d.date || today, method: d.method, ...(T.sided ? { left: d.left, right: d.right } : { trials: d.trials }), ...(d.method === 'video' ? { fps: d.fps } : {}) };
      J.store.saveTest(rec); J.draft.set(key, null); const v = E.score(rec).v;
      if (id === 'jump' && (p.goal == null || p.base == null) && S.profile) J.store.saveProfile({ base: E.round(v, 1), goal: E.round(J.plan.goalFor(v, p.level), 1) });
      setDone(rec);
    };
    if (done) return html`<${Result} rec=${done} onClose=${onClose} />`;
    const how = html`<div class="test-top"><${J.figure.Pic} ex=${EX[T.pic]} play=${true} /><ol class="steps">${T.how.map(h => html`<li>${h}</li>`)}</ol></div>`; // someone who has done it before gets straight to measuring
    const now = E.score({ test: id, trials: d.trials, left: d.left, right: d.right }), wall = d.method === 'wall', reach = p.reach;
    return html`<${J.ui.Sheet} title=${T.name} onClose=${onClose} wide foot=${html`<div class="tally"><span>${T.sided ? count ? 'Average of both sides' : 'Do both sides' : !d.trials.length ? 'No tries yet' : T.trials > 1 ? `Average of ${d.trials.length}` : 'Result'}</span><b>${now.v != null ? U.fmt(now.v, units) : '–'}</b></div><button class="btn main" disabled=${!canSave} onClick=${save}>${count && count < T.trials ? `Save with ${count}` : 'Save'}</button>`}>
      ${past.length ? html`<details class="more"><summary>How to do this test</summary>${how}</details>` : how}
      ${T.methods && T.methods.length > 1 && html`<${Choice} small label="How are you measuring?" options=${T.methods.map(m => [m, methodName[m]])} value=${d.method} onChange=${m => { if (m !== d.method) up({ method: m, trials: [] }); setErr(''); setCur(null); }} />`}
      ${T.sided && html`<${Choice} small label="Which leg?" options=${[['left', `Left, ${d.left.length} of ${T.trials}`], ['right', `Right, ${d.right.length} of ${T.trials}`]]} value=${side} onChange=${s => { setSide(s); setCur(null); }} />`}
      <div class="entry">
        ${d.method === 'video' && html`<${Clip} n=${d.trials.length} kind=${T.unit === 'rsi' ? 'rsi' : T.unit === 's' ? 'time' : 'air'} units=${units} onUse=${add} />`}
        ${d.method === 'watch' && T.unit === 's' && html`<${Watch} key=${'w' + d.trials.length} onUse=${add} />`}
        ${T.unit === 'bpm' && html`<${Recovery} key=${'r' + d.trials.length} onUse=${add} />`}
        ${wall && html`<${LenInput} key=${'t' + list.length} label="Highest touch" hint=${`Chalk or wet fingertips leave a mark. Your standing reach is ${E.len(reach, units, 'reach')}.`} kind="reach" units=${units} value=${cur} onChange=${setCur} />
          <div class="row"><button class="btn main" onClick=${() => add(cur != null ? cur - reach : null)}>Add this jump</button>${cur != null && cur > reach && html`<span class="equals">${E.len(cur - reach, units)} off the floor</span>`}</div>`}
        ${(d.method === 'manual' || !T.methods) && T.unit !== 'bpm' && (T.unit === 's' || T.unit === 'rsi'
          ? html`<${Field} key=${'m' + list.length} label=${T.unit === 's' ? 'Time' : 'Score'} unit=${T.unit === 's' ? 's' : ''} value=${cur ?? ''} onInput=${setCur} />`
          : html`<${LenInput} key=${side + list.length} label=${T.unit === 'len' ? 'Jump height' : T.label || 'Distance'} hint=${T.unit === 'len' ? 'From a jump mat, a Vertec or another app.' : ''} kind=${U.kind} units=${units} value=${cur} onChange=${setCur} />`)}
        ${(d.method === 'manual' || !T.methods) && T.unit !== 'bpm' && html`<button class="btn main" onClick=${() => add(typeof cur === 'string' ? parseFloat(cur.replace(',', '.')) : cur)}>Add ${T.sided ? `${side} leg` : 'it'}</button>`}
        ${err && html`<p class="err" role="alert">${err}</p>`}
      </div>
      ${list.length > 0 && html`<ul class="trials">${list.map((v, i) => html`<li><span>${T.sided ? `${side === 'left' ? 'Left' : 'Right'} ${i + 1}` : `Try ${i + 1}`}</span><b>${U.fmt(v, units)}</b><button class="round" onClick=${() => drop(i)} aria-label=${`Remove try ${i + 1}`}><${Icon} n="x" size=${18} /></button></li>`)}</ul>`}
      ${T.sided && now.sym != null && id === 'hop' && html`<p class="foot">Your ${now.weak} leg goes ${Math.round(now.sym)}% as far as the other.</p>`}
      <details class="more"><summary>Date and earlier results</summary>
        <div class="field-row"><label for=${'date-' + id}>Date</label><div class="box-in"><input id=${'date-' + id} type="date" max=${today} value=${d.date} onInput=${e => e.target.value && up({ date: e.target.value })} /></div></div>
        ${past.length ? html`<ul class="trials">${[...past].reverse().slice(0, 20).map(h => html`<li key=${h.id}><span>${shortDate(h.date)}</span><b>${U.fmt(h.v, units)}</b><${Danger} cls="btn small quiet" sure="Delete?" onDo=${() => J.store.remove('tests', h.id)}>Delete</${Danger}></li>`)}</ul>` : html`<p class="foot">No earlier results.</p>`}
      </details>
    </${J.ui.Sheet}>`;
  }

  function verdict(tests, id, units, start) {
    const t = E.trend(tests, id, start); if (!t || !t.change) return null; const c = t.change, amount = fmtTest(id, Math.abs(c.delta), units), days = E.diffDays(t.base.date, t.now.date);
    if (c.level === 'noise') return { tone: 'flat', title: 'Holding steady', body: `${amount} ${c.good ? 'better' : 'off'} since ${shortDate(t.base.date)}. That is inside normal day-to-day noise. A change needs to pass about ${fmtTest(id, c.need, units)} before you can trust it.` };
    return c.good ? { tone: 'good', title: `${amount} better`, body: `Since ${shortDate(t.base.date)}, ${many(days, 'day')} ago. ${c.level === 'clear' ? 'Too big to be a lucky day.' : 'Probably real. The next test will settle it.'}` } : { tone: 'watch', title: `${amount} off`, body: `Since ${shortDate(t.base.date)}. ${id === 'ear' ? 'Standing a little differently is the usual reason. Measure again in a week.' : 'Tired legs are the usual reason. Test again after two easy days.'}` };
  }
  // Moves the goal on from today's average, and says what it is now.
  function nextGoal(v) { const p = J.store.get().profile, goal = E.round(J.plan.goalFor(v, p.level), 1); J.store.saveProfile({ goal }); return goal; }
  function Result({ rec, onClose }) {
    const [next, setNext] = useState(null);
    const S = useStore(), p = S.profile || {}, units = p.units || 'in', T = TESTS[rec.test], sc = E.score(rec), v = verdict(S.tests, rec.test, units, p.start), jump = rec.test === 'jump' || rec.test === 'appr', mine = E.history(S.tests, rec.test), first = mine.length <= 1, met = rec.test === 'jump' && !first && next == null ? E.goalMet(E.trend(S.tests, 'jump', p.start), p.goal) : null;
    const nextUp = rec.test === 'ear' ? null : ['jump', 'appr', 'shuttle', 'hop'].find(t => t !== rec.test && !S.tests.some(x => x.test === t && E.diffDays(x.date, rec.date) <= 3 && E.diffDays(x.date, rec.date) >= -3));
    return html`<${J.ui.Sheet} title="Saved" onClose=${onClose} wide foot=${html`${nextUp ? html`<button class="btn" onClick=${() => J.open('test', { id: nextUp })}>Next: ${TESTS[nextUp].name.toLowerCase()}</button>` : html`<span></span>`}<button class="btn main" onClick=${onClose}>Done</button>`}>
      ${jump && p.reach ? html`<div class="result-wall"><${J.wall.Wall} height=${p.height} reach=${p.reach} jump=${sc.v} goal=${rec.test === 'jump' ? p.goal : null} units=${units} target=${J.targetOf(p)} label=${`You touch ${E.len(p.reach + sc.v, units, 'reach')}`} ><p class="big">${U1(rec.test, sc.v, units)}</p><p>${T.name}, average of ${sc.n}</p></${J.wall.Wall}></div>` : html`<div class="result-num"><p class="big">${fmtTest(rec.test, sc.v, units)}</p><p>${T.name}${sc.sym != null ? `. Left ${fmtTest(rec.test, sc.L, units)}, right ${fmtTest(rec.test, sc.R, units)}` : sc.n > 1 ? `, average of ${sc.n}. Best ${fmtTest(rec.test, sc.best, units)}` : ''}</p></div>`}
      ${met === 'met' ? html`<${Note} tone="good" title="Goal reached" action=${html`<button class="btn" onClick=${() => setNext(nextGoal(sc.v))}>Set the next goal</button>`}>You set out for ${E.len(p.goal, units)} and averaged ${fmtTest('jump', sc.v, units)}.</${Note}>` : next != null && html`<${Note} tone="good" title=${`Next goal: ${E.len(next, units)}`}>You can change it any time in your setup.</${Note}>`}
      ${v ? html`<${Note} tone=${v.tone} title=${v.title}>${v.body}</${Note}>` : html`<${Note} tone="good" title=${first ? 'First mark set' : 'Saved'}>${first && rec.test === 'jump' && p.goal ? `Your goal is set to ${E.len(p.goal, units)} by ${shortDate(E.addDays(p.start, 83))}. That is about what 12 weeks of this kind of training gives. You can change it in your setup.` : first ? 'Everything from here is compared with this.' : met === 'check' ? 'This is past your goal, but you measured a new way and that alone can shift the number. Stick with one method to be sure.' : 'You measured a different way last time, so this starts its own line on the chart.'}</${Note}>`}
      ${rec.test === 'hrr' && sc.v <= 12 && html`<${Note} tone="watch" title="That is a small drop">If the effort was hard and this keeps happening, it is worth mentioning to a doctor.</${Note}>`}
    </${J.ui.Sheet}>`;
  }
  const U1 = (id, v, u) => fmtTest(id, v, u);

  J.measure = { Recorder, LenInput, fmtTest, verdict, nextGoal, Clip, readClip: read };
})(window);
