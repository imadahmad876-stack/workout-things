/* Keeping a copy: everything in one file, to put somewhere safe or to carry to another phone. */
(function (root) {
  'use strict';
  const node = typeof module !== 'undefined' && module.exports, J = node ? { engine: require('./engine.js'), library: require('./library.js') } : root.JFC, E = J.engine, { EX, SPORTS, TESTS } = J.library;

  /* ---------- reading one back ----------
     Takes only what the coach understands, so a damaged or edited file can never break the app. */
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v), known = (list, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(list, k), isDay = s => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && E.addDays(s, 0) === s;
  const num = (v, a, b) => typeof v === 'number' && isFinite(v) && v >= a && v <= b ? v : null, words = (v, n) => typeof v === 'string' ? v.slice(0, n) : '', nums = (v, a, b) => (Array.isArray(v) ? v : []).filter(x => num(x, a, b) != null).slice(0, 40);
  const tidy = o => { for (const k in o) if (o[k] == null) delete o[k]; return o; }, WHERE = ['knee', 'ankle', 'hip', 'back', 'other'], oneOf = (v, list) => list.includes(v) ? v : null;
  const each = (o, fn) => { const out = {}; for (const [id, v] of Object.entries(isObj(o) ? o : {})) if (/^[A-Za-z0-9_\-.~]{1,60}$/.test(id) && id !== '__proto__' && isObj(v)) { const r = fn(v); if (r) out[id] = r; } return out; };

  function cleanPlan(p) {
    if (!isObj(p) || !isDay(p.start)) return null; const sports = (Array.isArray(p.sports) ? p.sports : []).filter(s => known(SPORTS, s)), days = v => [...new Set(nums(v, 0, 6).map(Math.floor))].sort(), on = days(p.days);
    if (!sports.length || on.length < 2 || num(p.height, 110, 235) == null || num(p.reach, 130, 320) == null) return null;
    return tidy({ v: 1, block: num(p.block, 1, 99) || 1, start: p.start, sports, level: oneOf(p.level, ['new', 'some', 'adv']) || 'some', eq: oneOf(p.eq, ['none', 'db', 'gym']) || 'none', days: on.slice(0, 4), play: days(p.play), mins: oneOf(p.mins, [30, 45, 60]) || 45, height: p.height, reach: p.reach, units: p.units === 'cm' ? 'cm' : 'in', sleepGoal: num(p.sleepGoal, 5, 12) || 8, base: num(p.base, 5, 160), goal: num(p.goal, 5, 160), place: oneOf(p.place, ['out', 'home']), homeEq: oneOf(p.homeEq, ['none', 'db']), ceiling: num(p.ceiling, 190, 1500), quiet: oneOf(p.quiet, [true, false]), posture: oneOf(p.posture, [true, false]) });
  }
  const cleanLog = e => isDay(e.date) && num(e.mins, 1, 600) != null && num(e.rpe, 0, 10) != null ? tidy({
    kind: e.kind === 'play' ? 'play' : 'train', date: e.date, at: num(e.at, 0, 9e15) ?? 0, key: words(e.key, 40) || null, title: words(e.title, 80) || (e.kind === 'play' ? null : 'Session'), rpe: e.rpe, mins: e.mins, contacts: num(e.contacts, 0, 9999), pain: num(e.pain, 0, 10) ?? 0, note: typeof e.note === 'string' ? words(e.note, 600) : null, sport: known(SPORTS, e.sport) ? e.sport : null, what: oneOf(e.what, ['game', 'practice']),
    items: Array.isArray(e.items) ? e.items.filter(x => isObj(x) && known(EX, x.id)).slice(0, 40).map(x => tidy({ id: x.id, sets: num(x.sets, 0, 50) ?? 0, reps: num(x.reps, 0, 500), kg: num(x.kg, 0, 700) })) : null,
  }) : null;
  const cleanTest = t => { if (!known(TESTS, t.test) || !isDay(t.date)) return null; const trials = nums(t.trials, 0.01, 999), left = nums(t.left, 0.01, 999), right = nums(t.right, 0.01, 999); if (!trials.length && !(left.length && right.length)) return null; return tidy({ test: t.test, date: t.date, at: num(t.at, 0, 9e15) ?? 0, method: t.method == null ? null : oneOf(t.method, ['video', 'wall', 'manual', 'watch']) || 'manual', fps: num(t.fps, 1, 2000), ...(trials.length ? { trials } : { left, right }) }); };
  const LIMITS = { sleep: [0, 24], rhr: [20, 150], hrv: [1, 500], sore: [0, 10], energy: [1, 5], pain: [0, 10], kg: [20, 350], vo2: [5, 100], hrr: [0, 150], steps: [0, 200000], kcal: [0, 20000], ate: [0, 20000] };
  const cleanDay = v => { const o = {}; for (const k in LIMITS) o[k] = num(v[k], ...LIMITS[k]); o.where = oneOf(v.where, WHERE); tidy(o); const auto = words(v.auto, 80).split(' ').filter(k => known(LIMITS, k) && o[k] != null); if (auto.length) o.auto = auto.join(' '); return Object.keys(o).length ? o : null; };
  function clean(raw) {
    let o = raw; if (typeof raw === 'string') try { o = JSON.parse(raw); } catch (e) { throw new Error('not-ours'); }
    if (!isObj(o) || o.app !== 'jump-coach') throw new Error('not-ours'); if (num(o.v, 1, 1) == null) throw new Error('newer');
    const health = {}; for (const [m, doc] of Object.entries(isObj(o.health) ? o.health : {})) if (/^\d{4}-(0[1-9]|1[0-2])$/.test(m) && isObj(doc) && isObj(doc.days)) { const days = {}; for (const [d, v] of Object.entries(doc.days)) if (isDay(`${m}-${d}`) && isObj(v)) { const c = cleanDay(v); if (c) days[d] = c; } if (Object.keys(days).length) health[m] = { days }; }
    const b = { profile: cleanPlan(o.profile), log: each(o.log, cleanLog), tests: each(o.tests, cleanTest), health, saved: typeof o.saved === 'string' && !isNaN(Date.parse(o.saved)) ? E.iso(new Date(o.saved)) : null };
    b.count = { log: Object.keys(b.log).length, tests: Object.keys(b.tests).length, days: Object.values(health).reduce((n, m) => n + Object.keys(m.days).length, 0) };
    if (!b.profile && !b.count.log && !b.count.tests && !b.count.days) throw new Error('empty'); return b;
  }
  const wrap = records => JSON.stringify({ app: 'jump-coach', v: 1, saved: new Date().toISOString(), ...records });
  if (node) { module.exports = { clean, wrap }; return; }

  const { html, useState } = root.htmPreact, { Icon, Sheet, Note, useStore, shortDate, many, onPhone } = J.ui;

  /* ---------- handing over a file ----------
     Claude's own save when the page is in Claude, the share sheet on a phone, a plain download anywhere else. */
  J.hand = async (filename, text, type) => {
    if (!J.solo) {
      let d = null; try { d = root.claude && root.claude.use ? await root.claude.use('downloads') : null; } catch (e) { /* not here */ }
      if (!d) { J.toast('Downloads aren’t available here. Open the page in Claude to save a copy.'); return false; }
      try { const r = await d.save({ filename, data: text }); if (r && r.status === 'declined') return false; J.toast('Your copy is on its way.'); return true; } catch (e) { J.toast('That download did not go through. Try again.'); return false; }
    }
    const file = new File([text], filename, { type });
    if (onPhone() && navigator.canShare && navigator.canShare({ files: [file] })) try { await navigator.share({ files: [file] }); return true; } catch (e) { if (e && e.name === 'AbortError') return false; /* the share sheet did not open: download it instead */ }
    const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); return true;
  };
  J.download = () => { const S = J.store.get(); return J.hand(`jump-coach-${S.sample ? 'sample' : E.iso()}.csv`, J.importer.csv(S), 'text/csv'); };

  // On its own phone the app is the only copy, so after a while with new records it asks for a backup.
  const last = () => J.draft.get('backup') || null, size = S => S.log.length + S.tests.length + Object.keys(S.days).length;
  J.backupDue = S => { if (!J.solo || S.sample || !S.profile) return false; const b = last(); return size(S) - (b ? b.n : 0) >= 10 && E.diffDays(b ? b.date : S.profile.start, E.iso()) >= 14; };

  const TROUBLE = { 'not-ours': ['That is not a backup from this coach', 'Pick the file whose name starts with jump-coach-backup.'], newer: ['That backup is from a newer version', 'Update the coach first, then try again.'], empty: ['There is nothing in that backup', 'It has no plan and no records that can be read.'] };
  function Backup({ onClose }) {
    const S = useStore(), [s, set] = useState({ step: 'start' }), b = last(), has = !!S.profile || size(S) > 0;
    const save = async () => { const n = size(S), ok = await J.hand(`jump-coach-backup-${E.iso()}.json`, wrap(J.store.backup()), 'application/json'); if (ok) { J.draft.set('backup', { date: E.iso(), n }); J.store.poke(); set({ step: 'saved' }); } };
    const pick = async e => { const f = e.target.files[0]; e.target.value = ''; if (!f) return; try { if (f.size > 20e6) throw new Error('not-ours'); set({ step: 'found', b: clean(await f.text()) }); } catch (err) { set({ step: 'bad', why: TROUBLE[err && err.message] || ['That file could not be opened', 'Try picking it again.'] }); } };
    const put = () => { const n = J.store.restore(s.b); J.toast(n ? `Added ${many(n, 'record')} from your backup.` : 'You already have everything in that backup.'); onClose(); J.go('today'); };
    const picker = (text, cls) => html`<label class=${cls}><${Icon} n="up" />${text}<input class="sr" type="file" accept=".json,application/json" onChange=${pick} /></label>`;
    if (s.step === 'found') { const c = s.b.count, rows = [['session or game', 'sessions and games', c.log], ['test', 'tests', c.tests], ['day of check-ins', 'days of check-ins', c.days]].filter(r => r[2]);
      return html`<${Sheet} title="Restore this backup?" onClose=${onClose} foot=${html`<button class="btn" onClick=${() => set({ step: 'start' })}>Different file</button><button class="btn main" onClick=${put}>Restore</button>`}><p class="lead">${s.b.saved ? `Saved ${shortDate(s.b.saved)}. ` : ''}It holds:</p><ul class="trials">${s.b.profile && html`<li><span>Your plan</span><b>from ${shortDate(s.b.profile.start)}</b></li>`}${rows.map(r => html`<li><span>${r[2] === 1 ? r[0] : r[1]}</span><b>${r[2]}</b></li>`)}</ul>${has && html`<p>${s.b.profile ? 'The plan in the backup replaces the one here. ' : ''}Records you already have stay as they are.</p>`}</${Sheet}>`; }
    return html`<${Sheet} title=${has ? 'Back up or move' : 'Restore a backup'} onClose=${onClose}>
      ${s.step === 'bad' && html`<${Note} tone="watch" title=${s.why[0]}>${s.why[1]}</${Note}>`}
      ${s.step === 'saved' && html`<${Note} tone="good" title="Backup made">${J.solo ? 'Keep it somewhere other than this phone, such as iCloud Drive or an email to yourself.' : 'To use it in the iPhone app, open the app and choose Restore a backup.'}</${Note}>`}
      ${has && html`<div class="entry"><p>${J.solo ? 'Your records are kept on this phone and nowhere else. Deleting the app deletes them, so save a backup now and then.' : 'Your records are already saved to your account. A backup is for your own copy, or for moving to the iPhone app.'}</p><button class=${s.step === 'saved' ? 'btn' : 'btn main'} onClick=${save}><${Icon} n="down" />Save a backup</button>${b && s.step !== 'saved' && html`<p class="foot">Last one: ${shortDate(b.date)}.</p>`}</div>`}
      <div class="entry"><h3>${has ? 'Put a backup back' : 'Pick up where you left off'}</h3><p>${has ? 'Its records are added to the ones here. Nothing is lost.' : 'Choose the file whose name starts with jump-coach-backup.'}</p>${picker('Restore a backup', has ? 'btn' : 'btn main')}</div>
      ${has && html`<div class="entry"><h3>For a spreadsheet</h3><p>One row a day, with every test and health number.</p><button class="btn" onClick=${J.download}><${Icon} n="table" />Save as CSV</button></div>`}
    </${Sheet}>`;
  }
  J.backup = { Backup, clean, wrap };
})(typeof globalThis !== 'undefined' ? globalThis : this);
