/* Saving. In Claude, your records live in this page's private database, under your own id, where nobody else can read them.
   A copy stays on this device so the page opens fast, and changes made offline wait in a queue until they are saved.
   In the Home Screen app there is no database: `alone` is set, and this device's copy is the only one. */
'use strict';
(function (root, make) {
  if (typeof module !== 'undefined' && module.exports) module.exports = make;
  else root.JFC.makeStore = make;
})(typeof globalThis !== 'undefined' ? globalThis : this, function makeStore({ engine: E, storage, claude, alone = false, timers = globalThis, key = 'jfc.v1' }) {
  const LISTS = ['log', 'tests', 'health'], blank = () => ({ profile: null, log: {}, tests: {}, health: {} });
  const isObj = v => v && typeof v === 'object' && !Array.isArray(v);
  const merge = (a, b) => { const o = { ...(isObj(a) ? a : {}) }; for (const k in b) o[k] = isObj(b[k]) ? merge(o[k], b[k]) : b[k]; return o; };
  const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

  let base = blank(), outbox = [], uid = null, db = null, home = '', sample = null, view = null, readOnly = false;
  let sync = 'connecting'; const got = new Set(), busy = new Set(), subs = new Set(), notes = new Set(); let tries = 0, retry = null, slow = null, saveSoon = null;

  /* ---------- this device's copy ---------- */
  const load = () => {
    let raw = null; try { raw = storage.getItem(key); const c = JSON.parse(raw || 'null'); if (c && c.base) { base = { ...blank(), ...c.base }; outbox = (c.outbox || []).map(o => ({ ...o, busy: false })); uid = c.uid || null; if (alone) { for (const o of outbox) put(base, o); outbox = []; } } }
    catch (e) { if (alone && raw) try { storage.setItem(key + '.unread', raw); } catch (x) { /* no room for it */ } } // unreadable copy: start clean. In Claude the database still has everything; on its own, set it aside.
  };
  const keep = () => { try { storage.setItem(key, JSON.stringify({ uid, base, outbox })); return true; } catch (e) { return false; } }; // storage full or blocked. In Claude that is fine: the database is the real record
  const keepSoon = () => { if (!saveSoon) saveSoon = timers.setTimeout(() => { saveSoon = null; keep(); }, 200); };

  function put(state, o) {
    const [list, id] = o.path.split('/');
    if (list === 'profile') { state.profile = o.op === 'del' ? null : o.op === 'set' ? o.data : merge(state.profile, o.data); return; }
    const l = state[list] = { ...state[list] };
    if (o.op === 'del') delete l[id]; else l[id] = o.op === 'set' ? o.data : merge(l[id], o.data);
  }
  function compute() {
    let s = sample; if (!s) { s = { ...base }; for (const o of outbox) put(s, o); }
    const list = o => Object.entries(o).map(([id, v]) => ({ ...v, id })).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : (a.at || 0) - (b.at || 0));
    const days = {};
    for (const [m, doc] of Object.entries(s.health)) for (const [d, v] of Object.entries(doc.days || {})) { const o = {}; for (const k in v) if (v[k] != null) o[k] = v[k]; if (Object.keys(o).length) days[`${m}-${d}`] = o; }
    view = { profile: s.profile, log: list(s.log), tests: list(s.tests), days, sample: !!sample, sync, readOnly, waiting: outbox.length, loaded: !!sample || !!base.profile || got.has('profile') || sync === 'local' };
  }
  const tell = () => { compute(); for (const f of subs) f(view); };
  const say = text => { for (const f of notes) f(text); };
  const setSync = s => { if (sync !== s) { sync = s; tell(); } };

  /* ---------- writing ---------- */
  // Many changes at once are shown and saved together.
  let held = false; const together = fn => { held = true; try { fn(); } finally { held = false; } settle(); };
  function settle() {
    if (held) return; if (sample) { tell(); return; }
    if (alone) { const ok = keep(); tell(); if (!ok) say('That could not be saved here. Free up some space on your phone, then try again.'); return; }
    keepSoon(); tell(); flush();
  }
  function write(path, op, data, more) {
    if (sample) { put(sample, { path, op, data }); settle(); return; }
    if (alone) { put(base, { path, op, data }); settle(); return; }
    let last = null; for (const o of outbox) if (o.path === path && !o.busy) last = o;
    if (last && op === 'del') { last.op = 'del'; last.data = null; } else if (last && op === 'set') { last.op = 'set'; last.data = data; }
    else if (last && op === 'merge' && last.op !== 'del') last.data = merge(last.data, data);
    else outbox.push({ path, op, data, ...more });
    settle();
  }
  const ref = path => { const [list, id] = path.split('/'); return list === 'profile' ? db.doc(`${home}/profile`) : db.doc(`${home}/lists/${list}/${id}`); };
  async function send(o) {
    const doc = ref(o.path), body = o.data && JSON.parse(JSON.stringify(o.data));
    if (o.op === 'del') return doc.delete();
    if (o.op === 'set') return doc.set(body);
    try { return await doc.update(body); } catch (e) { if (e && e.code === 'invalid_argument') return doc.set(body); throw e; } // nothing there yet to add to
  }
  function flush() {
    if (!db || sample || readOnly || retry) return;
    for (const o of [...outbox]) {
      if (busy.size >= 6) break; // a whole backup coming in goes a few records at a time
      if (o.busy || busy.has(o.path)) continue; // one write at a time for each record
      if (o.path === 'profile' && !got.has('profile')) continue; // never overwrite a plan we have not looked for yet
      o.busy = true; busy.add(o.path);
      send(o).then(() => { tries = 0; put(base, o); outbox = outbox.filter(x => x !== o); if (sync === 'waiting') sync = 'on'; }, e => {
        o.busy = false; const code = e && e.code;
        if (code === 'invalid_argument') { readOnly = true; sync = 'local'; say('This page can’t save for you here, so changes stay on this device.'); }
        else if (code === 'quota_exceeded') { sync = 'waiting'; readOnly = true; say('Storage is full. Delete some old records to keep saving.'); }
        else if (['revoked', 'not_granted', 'capability_disabled', 'capability_removed'].includes(code)) { db = null; sync = 'local'; }
        else { sync = 'waiting'; retry = timers.setTimeout(() => { retry = null; flush(); }, Math.min(60000, 2000 * 2 ** tries++) + Math.random() * 800); }
      }).then(() => { busy.delete(o.path); keepSoon(); tell(); if (!retry) flush(); });
    }
  }

  /* ---------- reading ---------- */
  function heard(what) { got.add(what); if (got.size === 4) { timers.clearTimeout(slow); if (sync === 'connecting' || sync === 'waiting') sync = 'on'; } }
  function listen() {
    const dead = () => { timers.clearTimeout(slow); setSync(got.size === 4 ? 'waiting' : 'local'); };
    db.doc(`${home}/profile`).onSnapshot(s => {
      if (s.metadata.fromCache && (!s.exists || base.profile)) return;
      if (s.exists) {
        // A plan made on this device before the saved one arrived gives way to the saved one.
        if (!got.has('profile') && outbox.some(o => o.path === 'profile' && o.fresh)) { outbox = outbox.filter(o => !(o.path === 'profile' && o.fresh)); say('Found your saved plan, so that one is back.'); }
        base.profile = s.data();
      } else base.profile = null;
      if (!s.metadata.fromCache) heard('profile'); keepSoon(); tell(); flush();
    }, dead);
    for (const l of LISTS) db.collection(`${home}/lists/${l}`).limit(1000).onSnapshot(s => {
      if (s.metadata.fromCache && (s.empty || Object.keys(base[l]).length)) return;
      base[l] = Object.fromEntries(s.docs.map(d => [d.id, d.data()]));
      if (!s.metadata.fromCache) heard(l); keepSoon(); tell(); flush();
    }, dead);
  }
  async function connect() {
    if (alone || !claude || !claude.use) { setSync('local'); return; }
    slow = timers.setTimeout(() => { if (sync === 'connecting') setSync('waiting'); }, 10000);
    let d = null, id = null;
    try { const [a, u] = await Promise.all([claude.use('db'), claude.use('user')]); d = a; id = u ? await u.id() : null; } catch (e) { /* same as not available */ }
    if (!d || !id) { timers.clearTimeout(slow); setSync('local'); return; }
    if (uid && uid !== id) { base = blank(); outbox = []; } // someone else's copy on a shared device
    uid = id; db = d; home = `data/users/${id}`; keep(); tell(); listen(); flush();
  }

  // What is really here, never the sample numbers.
  const real = () => { const s = { ...base }; for (const o of outbox) put(s, o); return s; };

  load(); compute();
  return {
    get: () => view, connect, newId, flushCopy: keep,
    subscribe(f) { subs.add(f); return () => subs.delete(f); },
    onNote(f) { notes.add(f); return () => notes.delete(f); },
    saveProfile(p) { const cur = view.profile; if (cur) write('profile', 'merge', p); else write('profile', 'set', p, { fresh: !got.has('profile') }); },
    saveDay(date, patch) {
      const v = {}, auto = (view.days[date] || {}).auto; for (const k in patch) v[k] = patch[k] === undefined || patch[k] === '' ? null : patch[k];
      if (auto) v.auto = auto.split(' ').filter(k => !(k in patch)).join(' ') || null; // typed over, so later imports leave it alone
      write(`health/${date.slice(0, 7)}`, 'merge', { days: { [date.slice(8)]: v } });
    },
    saveLog(e) { const id = e.id || newId(), { id: _, ...rest } = e; write(`log/${id}`, 'set', { at: Date.now(), ...rest }); return id; },
    saveTest(t) { const id = t.id || newId(), { id: _, ...rest } = t; write(`tests/${id}`, 'set', { at: Date.now(), ...rest }); return id; },
    remove(list, id) { write(`${list}/${id}`, 'del', null); },
    // Imported numbers fill gaps and refresh old imports, but never replace something typed by hand.
    importDays(days) {
      const months = {}, tests = []; let n = 0;
      for (const [date, v] of Object.entries(days)) {
        const have = view.days[date] || {}, { hrr, ...rest } = v, add = {};
        for (const k in rest) if (have[k] == null || (have.auto || '').split(' ').includes(k)) { if (have[k] !== rest[k]) add[k] = rest[k]; }
        const ks = Object.keys(add); if (ks.length) { add.auto = [...new Set([...(have.auto || '').split(' ').filter(Boolean), ...ks])].join(' '); ((months[date.slice(0, 7)] = months[date.slice(0, 7)] || {})[date.slice(8)]) = add; n += ks.length; }
        if (hrr && !view.tests.some(t => t.test === 'hrr' && t.date === date && t.method === 'watch')) tests.push({ test: 'hrr', date, method: 'watch', trials: [hrr] });
      }
      together(() => { for (const [m, d] of Object.entries(months)) write(`health/${m}`, 'merge', { days: d }); for (const t of tests.slice(-60)) this.saveTest(t); });
      return n + tests.length;
    },
    backup: () => JSON.parse(JSON.stringify(real())),
    // Adds a checked backup to what is here. The plan comes from the backup. Everything already here stays, and gaps are filled in.
    restore(b) {
      if (sample) return 0; const here = real(); let n = 0;
      together(() => {
        for (const l of ['log', 'tests']) for (const [id, rec] of Object.entries(b[l])) if (!here[l][id]) { write(`${l}/${id}`, 'set', rec); n++; }
        for (const [m, doc] of Object.entries(b.health)) {
          const days = {}; for (const [d, v] of Object.entries(doc.days)) {
            const have = view.days[`${m}-${d}`] || {}, add = {}; for (const k in v) if (k !== 'auto' && have[k] == null) add[k] = v[k];
            const got = Object.keys(add), old = (have.auto || '').split(' '), auto = [...old, ...(v.auto || '').split(' ').filter(k => got.includes(k))].filter(Boolean); if (!got.length) continue;
            if (auto.length) add.auto = [...new Set(auto)].join(' '); days[d] = add; n++;
          }
          if (Object.keys(days).length) write(`health/${m}`, 'merge', { days });
        }
        if (b.profile) write('profile', 'set', b.profile);
      });
      return n;
    },
    reload() { if (alone) { load(); tell(); } }, // another window of the app saved something
    poke: () => tell(), // something kept outside the records changed
    eraseAll() { if (sample) return; together(() => { for (const l of LISTS) for (const id of new Set([...Object.keys(base[l]), ...outbox.filter(o => o.path.startsWith(l + '/')).map(o => o.path.split('/')[1])])) write(`${l}/${id}`, 'del', null); write('profile', 'del', null); }); },
    startSample(data) { sample = data; tell(); },
    stopSample() { sample = null; tell(); flush(); },
  };
});
