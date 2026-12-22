/* Shared interface pieces: icons, sheets, inputs, sounds, drafts. */
(function (root) {
  'use strict';
  const J = root.JFC, { html, useState, useEffect, useRef } = root.htmPreact;
  J.solo = document.documentElement.hasAttribute('data-app'); // the Home Screen app, running on its own outside Claude

  /* ---------- icons, drawn on a 24 grid ---------- */
  const P = {
    today: 'M13.5 4.2a1.7 1.7 0 1 0 0-.01M9 21l2.6-5.6L10 12l1.2-4.4L7 9.5M11.200 7.600L15 9.500L18.500 5.500M11 12.500L15.500 14.500L14.500 19',
    plan: 'M4 6h16v14H4zM4 10.500h16M8.500 3v4M15.500 3v4M8 14.500h2M14 14.500h2',
    drills: 'M12 3L6 20h12zM4 20h16M9 12h6',
    test: 'M7 3v18M7 4h9M7 8h6M7 12h9M7 16h6M7 20h9',
    progress: 'M4 4v16h16M7.500 15l4-4.500 3 2.500L20 7',
    coach: 'M4 5h16v11h-8l-4.500 4v-4H4zM8 9h8M8 12h5',
    check: 'M5 12.500l4.500 4.500L19 7.500', x: 'M6 6l12 12M18 6L6 18', next: 'M9 5l7 7-7 7', back: 'M15 5l-7 7 7 7', play: 'M8 5v14l11-7z', pause: 'M8 5v14M16 5v14', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14',
    warn: 'M12 4L2.800 20h18.400zM12 10v4.500M12 17.200v.1', stop: 'M8.200 3h7.600L21 8.200v7.600L15.800 21H8.200L3 15.800V8.200zM12 8v5M12 16v.1', good: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM8 12.300l2.800 2.800L16 9.600', flat: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM8 12h8',
    watch: 'M12 17.500a5.500 5.500 0 1 0 0-11 5.500 5.500 0 0 0 0 11zM9 7l.7-4h4.600L15 7M9 17l.7 4h4.600l.7-4M12 9.500V12l1.700 1.200', steps: 'M7.500 13.500C5.500 13.500 4.500 11 4.500 8s1.200-5 2.800-5S10 5 10 8s-.7 5.500-2.500 5.500zM5.500 16.500h4M7.500 16.500v1.800M16.500 16.500c-2 0-3-2.500-3-5.500s1.200-5 2.800-5S19 8 19 11s-.7 5.500-2.500 5.500zM14.500 19.500h4', flame: 'M12 3c.5 3.500 5.500 5.700 5.500 11a5.500 5.500 0 0 1-11 0c0-2 .9-3.600 2-4.700.3 1.700 1 2.500 2 2.700C10 9 10.300 5.600 12 3z', fork: 'M6 3v5a2.500 2.500 0 0 0 5 0V3M8.500 3v18M17 21v-7.500c-2 0-3-1.300-3-4.500s1.300-6 3-6z',
    gear: 'M4 7.5h8.5M18.5 7.5H20M15.5 10.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4 16.5h1.5M11.5 16.5H20M8.5 19.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
    bin: 'M5 7h14M9.500 7V4.500h5V7M7 7l1 13h8l1-13', edit: 'M4 20l1-4.500L16 4.500l3.500 3.500-11 11z', down: 'M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14', up: 'M12 15.500V4.500M7.500 9L12 4.500 16.500 9M5 20h14',
    video: 'M4 6.500h11v11H4zM15 10.500l5-3v9l-5-3', hand: 'M8 12V6.500a1.500 1.500 0 0 1 3 0V11V4.500a1.500 1.500 0 0 1 3 0V11V6.500a1.500 1.500 0 0 1 3 0V15c0 3.500-2 6-5.500 6S6.500 19 5 14.500c-.5-1.600 1.400-2.400 2.200-1z', clock: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM12 7v5.300l3.500 2', type: 'M5 6h14v12H5zM8 10h.1M12 10h.1M16 10h.1M8 14h8',
    sound: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a8 8 0 0 1 0 11', mute: 'M4 9.500v5h3.500L12 18.500v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5', heart: 'M12 20C5 15 3.500 11.500 3.500 8.800A4.300 4.300 0 0 1 12 7.500a4.300 4.300 0 0 1 8.500 1.300C20.500 11.500 19 15 12 20z', moon: 'M19.500 14.500A8 8 0 0 1 9.500 4.500a8 8 0 1 0 10 10z', ball: 'M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18zM3 12h18M12 3v18M5.500 5.800c3.500 3.500 3.500 8.900 0 12.400M18.500 5.800c-3.500 3.500-3.500 8.900 0 12.400', search: 'M10.500 17a6.500 6.500 0 1 1 0-13 6.500 6.500 0 0 1 0 13zM15.500 15.500L20 20', spark: 'M12 3l1.900 6.100L20 11l-6.100 1.900L12 19l-1.900-6.100L4 11l6.100-1.900z', table: 'M4 5h16v14H4zM4 10h16M4 14.500h16M10 5v14', share: 'M8.500 9.500H6V20h12V9.500h-2.500M12 14.500V3.500M8.500 7L12 3.500 15.500 7', addsq: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM12 8.500v7M8.500 12h7', dots: 'M5.500 12h.01M12 12h.01M18.500 12h.01', copy: 'M9 9h11v11H9zM15 9V4H4v11h5',
  };
  const Icon = ({ n, size = 22, fill }) => html`<svg class="icon" width=${size} height=${size} viewBox="0 0 24 24" aria-hidden="true"><path d=${P[n]} fill=${fill ? 'currentColor' : 'none'} stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" /></svg>`;

  /* ---------- words for dates ---------- */
  const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], DAY = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'], DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const E = J.engine;
  const shortDate = s => `${MON[+s.slice(5, 7) - 1]} ${+s.slice(8)}`;
  const nameDay = (s, today) => { const d = E.diffDays(today, s); return d === 0 ? 'Today' : d === 1 ? 'Tomorrow' : d === -1 ? 'Yesterday' : Math.abs(d) < 7 ? (d < 0 ? 'Last ' : '') + DAYS[E.dow(s)] : `${DAY[E.dow(s)]}, ${shortDate(s)}`; };
  const clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const many = (n, one, more) => `${n} ${n === 1 ? one : more || one + 's'}`;

  /* ---------- sheets: a real dialog, so focus, Escape and screen readers work ---------- */
  function Sheet({ title, onClose, children, full, foot, wide, sticky }) {
    const ref = useRef(null), close = useRef(onClose); close.current = onClose;
    useEffect(() => {
      const d = ref.current, back = document.activeElement; if (!d.open) d.showModal(); d.focus({ preventScroll: true }); document.documentElement.classList.add('has-sheet');
      return () => { if (d.open) d.close(); if (!document.querySelector('dialog[open]')) document.documentElement.classList.remove('has-sheet'); if (back && back.focus) back.focus({ preventScroll: true }); };
    }, []);
    return html`<dialog ref=${ref} tabindex="-1" class=${'sheet' + (full ? ' full' : '') + (wide ? ' wide' : '')} aria-label=${title}
      onCancel=${e => { e.preventDefault(); if (!sticky) close.current(); }} onClick=${e => { if (e.target === ref.current && !sticky && !full) close.current(); }}>
      <div class="sheet-in"><header class="sheet-top"><h2>${title}</h2><button class="round" onClick=${() => close.current()} aria-label="Close"><${Icon} n="x" /></button></header>
      <div class="sheet-body">${children}</div>${foot && html`<footer class="sheet-foot">${foot}</footer>`}</div></dialog>`;
  }

  /* ---------- inputs ---------- */
  let ids = 0; const useId = p => { const r = useRef(null); if (!r.current) r.current = `${p}-${++ids}`; return r.current; };
  // One or many choices, as real radio buttons or checkboxes.
  function Choice({ label, options, value, onChange, multi, max, hint, small, id, cls = '', bare }) {
    const name = useId('c'), on = v => multi ? value.includes(v) : value === v;
    const flip = v => { if (!multi) return onChange(v); if (value.includes(v)) onChange(value.filter(x => x !== v)); else if (!max || value.length < max) onChange([...value, v]); };
    return html`<fieldset class=${`choice ${small ? 'small' : ''} ${cls}`} id=${id}><legend class=${bare ? 'sr' : ''}>${label}${hint && html`<small>${hint}</small>`}</legend><div class="opts">
      ${options.map(([v, text, sub]) => html`<label key=${String(v)} class=${on(v) ? 'opt on' : 'opt'}><input type=${multi ? 'checkbox' : 'radio'} name=${name} checked=${on(v)} disabled=${multi && max && value.length >= max && !on(v)} onChange=${() => flip(v)} /><span>${text}${sub && html`<small>${sub}</small>`}</span></label>`)}
    </div></fieldset>`;
  }
  function Field({ label, hint, value, onInput, unit, placeholder, mode = 'decimal', error, id, type = 'text' }) {
    const auto = useId('f'), i = id || auto;
    return html`<div class=${'field-row' + (error ? ' bad' : '')}><label for=${i}>${label}${hint && html`<small>${hint}</small>`}</label>
      <div class="box-in"><input id=${i} type=${type} inputmode=${mode} autocomplete="off" value=${value ?? ''} placeholder=${placeholder || ''} onInput=${e => onInput(e.target.value)} aria-invalid=${!!error} aria-describedby=${error ? i + '-e' : null} />${unit && html`<span class="unit">${unit}</span>`}</div>
      ${error && html`<p class="err" id=${i + '-e'}>${error}</p>`}</div>`;
  }
  // A number with minus and plus. Starts from `from` when empty, so a tap never jumps to zero.
  function Stepper({ label, value, onChange, step = 1, min = 0, max = 999, from = 0, unit, digits = 0, hint }) {
    const i = useId('s'), [text, setText] = useState(null), clean = v => E.round(E.clamp(v, min, max), 3);
    const show = text != null ? text : value == null ? '' : Number(value).toFixed(digits).replace(/\.?0+$/, m => m.includes('.') ? '' : m);
    const bump = d => { setText(null); onChange(clean(value == null ? from : Number(value) + d)); };
    const type = t => { setText(t); const v = parseFloat(t.replace(',', '.')); if (t.trim() === '') onChange(null); else if (isFinite(v) && v >= min && v <= max) onChange(clean(v)); };
    return html`<div class="stepper"><label for=${i}>${label}${hint && html`<small>${hint}</small>`}</label><div class="step-in">
      <button type="button" class="round" onClick=${() => bump(-step)} aria-label=${`Less ${label}`}><${Icon} n="minus" /></button>
      <span class="step-val" onClick=${e => e.currentTarget.querySelector('input').focus()}><input id=${i} style=${`width:calc(${(show || String(from)).length}ch + 12px)`} inputmode="decimal" autocomplete="off" value=${show} placeholder=${value == null ? String(from) : ''} onInput=${e => type(e.target.value)} onBlur=${() => setText(null)} />${unit && html`<span class="unit">${unit}</span>`}</span>
      <button type="button" class="round" onClick=${() => bump(step)} aria-label=${`More ${label}`}><${Icon} n="plus" /></button></div></div>`;
  }
  function Scale({ label, value, onChange, min = 0, max = 10, ends, says }) {
    const i = useId('r'), v = value ?? min;
    return html`<div class="scale"><label for=${i}>${label}</label><output for=${i} class=${value == null ? 'unset' : ''}>${value == null ? 'Not set' : `${v}/${max}`}${says && value != null ? html`<small>${says(v)}</small>` : ''}</output>
      <input id=${i} type="range" min=${min} max=${max} step="1" value=${v} class=${value == null ? 'unset' : ''} style=${`--p:${(v - min) / (max - min) * 100}%`} onInput=${e => onChange(+e.target.value)} onClick=${e => value == null && onChange(+e.target.value)} />
      ${ends && html`<div class="ends"><span>${ends[0]}</span><span>${ends[1]}</span></div>`}</div>`;
  }
  // Deleting takes two taps on the same button instead of a pop-up.
  function Danger({ children, sure = 'Tap again to delete', onDo, cls = 'btn quiet' }) {
    const [armed, arm] = useState(false); useEffect(() => { if (!armed) return; const t = setTimeout(() => arm(false), 4000); return () => clearTimeout(t); }, [armed]);
    return html`<button type="button" class=${cls + (armed ? ' armed' : '')} onClick=${() => armed ? (arm(false), onDo()) : arm(true)}>${armed ? sure : children}</button>`;
  }
  const TONE = { good: ['good', 'Good'], watch: ['warn', 'Watch'], stop: ['stop', 'Stop'], flat: ['flat', 'Steady'] };
  const Note = ({ tone, title, children, action }) => html`<div class=${`note ${tone}`}><${Icon} n=${TONE[tone][0]} /><div><h3><span class="sr">${TONE[tone][1]}: </span>${title}</h3><p>${children}</p>${action}</div></div>`;

  /* ---------- sound: short beeps and spoken calls, only after a tap ---------- */
  let ctx = null, voiced = false, said = null; const quiet = () => J.draft.get('mute') === true, calm = p => { if (p && p.catch) p.catch(() => {}); };
  // iPhones only let sound start inside a tap, and most of these sounds come from a timer later. So every tap in a sheet gets the sound ready.
  function wakeSound() { if (quiet()) return; try { ctx = ctx || new (root.AudioContext || root.webkitAudioContext)(); if (ctx.state !== 'running') calm(ctx.resume()); } catch (e) { /* no audio here */ } }
  // The voice needs the same thing once: a silent word, said inside a tap.
  function wakeVoice() { if (voiced || quiet() || !root.speechSynthesis) return; voiced = true; try { said = new SpeechSynthesisUtterance('.'); said.volume = 0; speechSynthesis.speak(said); } catch (e) { /* no voice here */ } }
  document.addEventListener('click', e => { if (e.target.closest && e.target.closest('dialog')) wakeSound(); }, true);
  document.addEventListener('touchstart', () => {}, { passive: true }); // without this, buttons on an iPhone never show that they are being pressed
  function beep(freq = 880, ms = 120, gain = 0.25) {
    if (quiet()) return; try { ctx = ctx || new (root.AudioContext || root.webkitAudioContext)(); if (ctx.state !== 'running') calm(ctx.resume()); const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = freq; g.gain.setValueAtTime(gain, ctx.currentTime); g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + ms / 1000); o.connect(g).connect(ctx.destination); o.start(); o.stop(ctx.currentTime + ms / 1000 + 0.02); } catch (e) { /* no audio here */ }
  }
  function speak(text) { if (quiet() || !root.speechSynthesis) return; try { if (speechSynthesis.speaking || speechSynthesis.pending) speechSynthesis.cancel(); said = new SpeechSynthesisUtterance(text); said.rate = 1.25; said.lang = 'en-US'; speechSynthesis.speak(said); } catch (e) { /* no voice here */ } }
  const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) { /* not a phone */ } };
  function Mute() { const [m, set] = useState(quiet()); return html`<button class="round" onClick=${() => { J.draft.set('mute', !m); set(!m); if (m) { wakeSound(); wakeVoice(); beep(); } }} aria-label=${m ? 'Turn sound on' : 'Turn sound off'} aria-pressed=${m}><${Icon} n=${m ? 'mute' : 'sound'} /></button>`; }
  const onPhone = () => !!root.matchMedia && root.matchMedia('(pointer: coarse)').matches;
  const Silent = () => onPhone() ? html`<p class="foot">No sound? Turn off your phone’s silent mode.</p>` : null;

  // Keeps the screen on while `on`. A phone takes this back whenever you leave the app, and may want a tap before it gives it again.
  function useAwake(on) {
    useEffect(() => {
      if (!on || !navigator.wakeLock) return; let lock = null, gone = false, asking = false;
      const get = () => { if (gone || asking || document.visibilityState !== 'visible' || (lock && !lock.released)) return; asking = true; navigator.wakeLock.request('screen').then(l => { asking = false; if (gone) calm(l.release()); else lock = l; }, () => { asking = false; }); };
      get(); document.addEventListener('visibilitychange', get); document.addEventListener('click', get, true);
      return () => { gone = true; document.removeEventListener('visibilitychange', get); document.removeEventListener('click', get, true); if (lock) calm(lock.release()); };
    }, [on]);
  }

  /* ---------- drafts: half-finished work kept on this device ---------- */
  const held = {}; J.draft = {
    get(k) { if (k in held) return held[k]; try { return JSON.parse(localStorage.getItem('jfc.d.' + k)); } catch (e) { return null; } },
    set(k, v) { held[k] = v; try { v == null ? localStorage.removeItem('jfc.d.' + k) : localStorage.setItem('jfc.d.' + k, JSON.stringify(v)); } catch (e) { /* memory still has it */ } },
  };

  function useStore() { const [v, set] = useState(J.store.get()); useEffect(() => { set(J.store.get()); return J.store.subscribe(set); }, []); return v; }
  // A clock that only wakes the page when someone is looking at a countdown.
  function useTick(on, ms = 250) { const [, set] = useState(0); useEffect(() => { if (!on) return; const t = setInterval(() => set(n => n + 1), ms); return () => clearInterval(t); }, [on, ms]); return performance.now(); }
  function useSize(ref) { const [s, set] = useState([0, 0]); useEffect(() => { const el = ref.current; if (!el) return; const ro = new ResizeObserver(() => { const r = el.getBoundingClientRect(); set(o => Math.abs(o[0] - r.width) < 1 && Math.abs(o[1] - r.height) < 1 ? o : [Math.round(r.width), Math.round(r.height)]); }); ro.observe(el); return () => ro.disconnect(); }, []); return s; }

  J.ui = { Icon, Sheet, Choice, Field, Stepper, Scale, Danger, Note, TONE, Mute, Silent, beep, speak, buzz, wakeVoice, useAwake, onPhone, useStore, useTick, useSize, useId, shortDate, nameDay, clock, many, DAY, DAYS, MON };
})(window);
