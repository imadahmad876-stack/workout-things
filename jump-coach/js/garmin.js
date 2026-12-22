/* Only in the Home Screen app: numbers from a Garmin watch, by way of Intervals.icu.
   Garmin does not let web pages read from it. Intervals.icu gets the daily numbers from Garmin and does let them.
   The key is kept on this phone, outside the records, so it is never in a backup. It only ever goes to Intervals.icu. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, J = node ? { engine: require('../../coach/js/engine.js') } : root.JFC, E = J.engine;

  /* ---------- from their words to ours ---------- */
  const isDay = d => typeof d === 'string' && /^\d{4}-\d\d-\d\d$/.test(d), num = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b ? v : null, rows = v => (Array.isArray(v) ? v : []).filter(x => x && typeof x === 'object');
  function read(wellness, workouts, today) {
    const days = {}, put = (d, k, v) => { if (v != null) (days[d] = days[d] || {})[k] = v; }, r = (v, n) => v == null ? null : E.round(v, n);
    for (const w of rows(wellness)) {
      const d = w.id; if (!isDay(d) || d > today) continue;
      put(d, 'sleep', r(num(w.sleepSecs, 1800, 86400) && w.sleepSecs / 3600, 1) || null); put(d, 'hrv', r(num(w.hrv, 1, 400), 0)); put(d, 'vo2', r(num(w.vo2max, 10, 95), 1));
      if (!w.tempRestingHR) put(d, 'rhr', r(num(w.restingHR, 25, 130), 0)); if (!w.tempWeight) put(d, 'kg', r(num(w.weight, 27, 230), 2)); // "temp" ones are copied from an earlier day, not measured
      if (d < today) { put(d, 'steps', r(num(w.steps, 1, 2e5), 0)); put(d, 'ate', r(num(w.kcalConsumed, 1, 2e4), 0)); } // still counting today
    }
    for (const a of rows(workouts)) { const d = String(a.start_date_local || '').slice(0, 10), v = num(a.calories, 1, 2e4); if (isDay(d) && d <= today && v != null) put(d, 'kcal', Math.round(((days[d] || {}).kcal || 0) + v)); }
    return days;
  }
  const tidyKey = s => String(s || '').replace(/^\s*API_KEY\s*:/i, '').replace(/\s+/g, ''), looksRight = k => /^[\x21-\x39\x3b-\x7e]{8,200}$/.test(k);
  if (node) { module.exports = { read, tidyKey, looksRight }; return; }

  /* ---------- fetching ---------- */
  const { html, useState } = root.htmPreact, { Icon, Danger, Note, Sheet, useStore, shortDate } = J.ui, API = 'https://intervals.icu/api/v1/athlete/0/', MIN = 60000;
  const link = () => J.draft.get('link'), keep = x => { J.draft.set('link', x); J.store.poke(); }, fail = why => Object.assign(new Error(why), { why });
  async function ask(key, what, query) {
    const stop = new AbortController(), t = setTimeout(() => stop.abort(), 20000); let r;
    try { r = await fetch(`${API}${what}?${new URLSearchParams(query)}`, { headers: { Authorization: `Basic ${btoa(`API_KEY:${key}`)}`, Accept: 'application/json' }, credentials: 'omit', cache: 'no-store', signal: stop.signal }); if (r.ok) return await r.json(); }
    catch (e) { throw fail('away'); } finally { clearTimeout(t); }
    throw fail(r.status === 401 || r.status === 403 ? 'key' : r.status === 429 ? 'busy' : 'down');
  }
  let going = null;
  // Gets the days since last time, and a week more in case something arrived late. The first time it goes back three months.
  function sync(key = (link() || {}).key) {
    if (going) return going; const old = link(), same = old && old.key === key, today = E.iso(), from = same && old.to ? E.addDays(old.to < today ? old.to : today, -7) : E.addDays(today, -90), span = { oldest: from < E.addDays(today, -365) ? E.addDays(today, -365) : from, newest: today };
    return going = (async () => {
      try {
        const [w, a] = await Promise.all([ask(key, 'wellness', { ...span, fields: 'id,sleepSecs,restingHR,tempRestingHR,hrv,weight,tempWeight,vo2max,steps,kcalConsumed' }), ask(key, 'activities', { oldest: span.oldest, newest: `${today}T23:59:59`, fields: 'id,start_date_local,calories' }).catch(() => [])]), days = read(w, a, today);
        if (same && (link() || {}).key !== key) return { off: true }; // disconnected while it was looking
        keep({ key, to: today, at: Date.now(), ok: Date.now() }); return { added: J.store.importDays(days), days };
      } catch (e) { const why = e.why || 'down', now = link(); if (same && now && now.key === key) keep({ ...now, at: Date.now(), bad: why === 'key' ? 'key' : now.bad }); return { why }; }
      finally { going = null; }
    })();
  }
  // Looks by itself when the app is opened: every few minutes until last night is in, then now and then.
  function look() {
    const l = link(), S = J.store.get(); if (!l || !S.profile || S.sample || document.visibilityState !== 'visible' || root.navigator.onLine === false) return;
    const d = S.days[E.iso()] || {}, wait = l.bad ? 360 : d.sleep != null && d.rhr != null ? 30 : 3; if (Date.now() - (l.at || 0) > wait * MIN || l.at > Date.now()) sync();
  }
  root.addEventListener('load', look); document.addEventListener('visibilitychange', look); root.addEventListener('online', look);

  /* ---------- on screen ---------- */
  const when = t => { const d = E.iso(new Date(t)); return d === E.iso() ? `today at ${new Date(t).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}` : `on ${shortDate(d)}`; };
  const TROUBLE = { key: ['That key was not accepted', 'Copy it again from Developer Settings on Intervals.icu, then paste it here.'], away: ['Can’t reach Intervals.icu', 'Check your signal, then try again.'], busy: ['Intervals.icu is busy', 'Wait a few minutes, then try again.'], down: ['Intervals.icu had a problem', 'Try again in a few minutes.'] };
  const Button = ({ cls = 'btn' }) => { useStore(); return html`<button class=${cls} onClick=${() => J.open('garmin')}><${Icon} n="watch" />${link() ? 'Garmin connection' : 'Connect your Garmin'}</button>`; };
  function Line() {
    useStore(); const l = link(); if (!l) return null;
    if (l.bad) return html`<div class="stopped"><${Note} tone="watch" title="Garmin numbers have stopped" action=${html`<button class="btn" onClick=${() => J.open('garmin')}>Fix it</button>`}>Intervals.icu no longer accepts your key.</${Note}></div>`;
    return html`<p class="foot">${l.ok ? `Garmin last checked ${when(l.ok)}. ` : ''}<button class="link" onClick=${() => J.open('garmin')}>Garmin connection</button></p>`;
  }
  const count = v => Math.round(v).toLocaleString(), SHOW = [['sleep', 'Sleep', v => `${v} h`], ['rhr', 'Resting heart rate', v => `${v} bpm`], ['hrv', 'HRV', v => `${v} ms`], ['steps', 'Steps', count], ['kcal', 'Workout calories', count], ['ate', 'Calories eaten', count], ['kg', 'Weight', (v, u) => E.kgText(v, u)]], ALWAYS = ['sleep', 'rhr', 'hrv', 'steps', 'kcal'];
  function Connect({ onClose }) {
    const S = useStore(), l = link(), [key, setKey] = useState(''), [busy, setBusy] = useState(false), [bad, setBad] = useState(null), [fresh, setFresh] = useState(false), units = (S.profile || {}).units || 'in';
    const go = async k => { setBad(null); setBusy(true); const r = await sync(k); setBusy(false); if (r.why) setBad(r.why); else if (!r.off) { setKey(''); setFresh(true); } };
    const start = e => { e.preventDefault(); const k = tidyKey(key); if (!looksRight(k)) setBad('key'); else go(k); }, wrong = bad && html`<${Note} tone="watch" title=${TROUBLE[bad][0]}>${TROUBLE[bad][1]}</${Note}>`;
    const form = html`<form class="entry" onSubmit=${start}><div class="field-row"><label for="icu-key">Your key</label><div class="box-in"><input id="icu-key" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck=${false} enterkeyhint="done" value=${key} onInput=${e => setKey(e.target.value)} placeholder="Paste it here" /></div></div><button class="btn main" disabled=${busy || !key.trim()}>${busy ? 'Connecting…' : 'Connect'}</button></form>`;
    if (S.sample) return html`<${Sheet} title="Connect your Garmin" onClose=${onClose}><p>Leave the sample numbers first, then connect.</p></${Sheet}>`;
    if (!l) return html`<${Sheet} title="Connect your Garmin" onClose=${onClose}>
      <p class="lead">Your numbers come by way of Intervals.icu, a free website that Garmin can send them to.</p>
      <ol class="steps"><li><b>Make an account.</b> Open Intervals.icu in Safari and sign up.</li><li><b>Connect Garmin there.</b> In Settings, find Connections and choose Garmin. Let it share your health data.</li><li><b>Copy your key.</b> Also in Settings, under Developer Settings, make an API key and copy it.</li><li><b>Paste it below.</b> You only do this once.</li></ol>
      <a class="btn" href="https://intervals.icu/" target="_blank" rel="noopener noreferrer">Open Intervals.icu</a>${wrong}${form}
      <p class="foot">Intervals.icu keeps its own copy of your Garmin numbers. Your key stays on this phone and only goes to Intervals.icu.</p></${Sheet}>`;
    const from = E.addDays(E.iso(), -90), ds = Object.keys(S.days).filter(d => d >= from).sort().reverse(), last = SHOW.map(([k, name, say]) => { const d = ds.find(x => S.days[x][k] != null); return { k, name, d, v: d && say(S.days[d][k], units) }; }), any = last.some(x => x.d), none = k => !last.find(x => x.k === k).d;
    return html`<${Sheet} title="Garmin connection" onClose=${onClose}>
      ${l.bad && !bad ? html`<${Note} tone="watch" title="Your key has stopped working">Make a new one on Intervals.icu, under Developer Settings, then paste it here.</${Note}>` : wrong || (fresh ? html`<${Note} tone=${any ? 'good' : 'watch'} title=${any ? 'Connected' : 'Connected, but nothing has arrived yet'}>${any ? 'New numbers come in by themselves when you open the app.' : 'Garmin sends numbers after your watch syncs. The app looks again each time you open it.'}</${Note}>` : html`<p class="lead">${l.ok ? `Last checked ${when(l.ok)}.` : 'Not checked yet.'}</p>`)}
      ${l.bad ? form : html`<div class="entry"><h3>Latest numbers</h3><ul class="trials">${last.filter(x => x.d || ALWAYS.includes(x.k)).map(x => html`<li><span>${x.name}${x.d && html`<small>${x.d === E.iso() ? 'Today' : shortDate(x.d)}</small>`}</span><b>${x.v || 'None yet'}</b></li>`)}</ul><button class="btn main" disabled=${busy} onClick=${() => go(l.key)}>${busy ? 'Checking…' : 'Check now'}</button></div>
      ${none('hrv') && !none('rhr') && html`<p>No HRV? Your watch has to record it overnight. Look for HRV Status in Garmin Connect.</p>`}
      <p class="foot">Steps appear once the day is over. Calories cover the workouts you record. The calories you burn over a whole day don’t come through, so that number stays in Garmin Connect. Anything you type yourself is kept.</p>`}
      <div class="entry"><${Danger} sure="Tap again to disconnect" onDo=${() => { keep(null); setFresh(false); setBad(null); J.toast('Disconnected. Numbers already here stay.'); }}>Disconnect</${Danger}></div></${Sheet}>`;
  }
  J.garmin = { Connect, Button, Line, sync, look };
})(typeof window !== 'undefined' ? window : globalThis);
