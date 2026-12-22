/* A stand-in for the page database that follows its published contract: frozen snapshots, whole-doc set, merge-only update, private subtrees. */
(function (root, make) { if (typeof module !== 'undefined' && module.exports) module.exports = make; else root.makeFakeDb = make; })(typeof globalThis !== 'undefined' ? globalThis : this, function makeFakeDb({ uid = 'u1', delay = 3, docs = {}, canWrite = true } = {}) {
  const listeners = new Set(), log = []; let down = false; const wait = (ms = delay) => new Promise(r => setTimeout(r, ms));
  const seg = p => { const s = p.split('/'); if (s.some(x => !/^[A-Za-z0-9_\-.~:@+]+$/.test(x))) throw new TypeError('bad path ' + p); return s; };
  const deep = o => { if (o && typeof o === 'object') { Object.values(o).forEach(deep); Object.freeze(o); } return o; }, copy = o => JSON.parse(JSON.stringify(o));
  const mine = p => !p.startsWith('data/users/') || p.startsWith(`data/users/${uid}/`), fail = code => Promise.reject({ code, message: code });
  const merge = (a, b) => { const o = { ...a }; for (const k in b) o[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(o[k] && typeof o[k] === 'object' ? o[k] : {}, b[k]) : b[k]; return o; };
  const inflight = {};
  const snap = (p, meta) => { const has = p in docs && mine(p), d = has ? deep(copy(docs[p])) : undefined; return Object.freeze({ id: p.split('/').pop(), exists: has, data: () => d, metadata: meta || { fromCache: false, hasPendingWrites: false } }); };
  const qsnap = (c, meta) => { const list = Object.keys(docs).filter(p => p.startsWith(c + '/') && !p.slice(c.length + 1).includes('/') && mine(p)).sort().map(p => snap(p, meta)); return { docs: list, size: list.length, empty: !list.length, docChanges: () => [], metadata: meta || { fromCache: false, hasPendingWrites: false } }; };
  const fire = () => { for (const l of listeners) setTimeout(() => listeners.has(l) && !down && l.go(), delay); };
  async function op(p, name, fn) {
    if (inflight[p]) log.push(`OVERLAP ${p}`); inflight[p] = 1;
    try { await wait(); log.push(`${name} ${p}`); if (down) return await fail('unavailable'); if (!mine(p) || !canWrite) return await fail('invalid_argument'); await fn(); fire(); } finally { inflight[p] = 0; }
  }
  const sub = (go, next) => { const l = { go: () => next(go()) }; listeners.add(l); setTimeout(() => listeners.has(l) && !down && l.go(), delay * 2); return () => listeners.delete(l); };
  const doc = p => { if (seg(p).length % 2) throw new TypeError(`${p} has an odd number of segments`); return {
    id: p.split('/').pop(), path: p, get: async () => { await wait(); return snap(p); },
    set: d => op(p, 'set', async () => { if (!d || typeof d !== 'object' || Array.isArray(d)) return fail('invalid_argument'); if (JSON.stringify(d).length > 262144) return fail('invalid_argument'); docs[p] = copy(d); }),
    update: d => op(p, 'update', async () => { if (!(p in docs)) return fail('invalid_argument'); docs[p] = merge(docs[p], copy(d)); }),
    delete: () => op(p, 'delete', async () => { delete docs[p]; }), onSnapshot: (n, e) => sub(() => snap(p), n), collection: c => coll(`${p}/${c}`) }; };
  const coll = c => { if (seg(c).length % 2 === 0) throw new TypeError(`${c} has an even number of segments`); const q = { path: c, doc: id => doc(`${c}/${id || Math.random().toString(36).slice(2)}`), where: () => q, orderBy: () => q, limit: () => q, get: async () => { await wait(); return qsnap(c); }, onSnapshot: (n, e) => sub(() => qsnap(c), n) }; return q; };
  return { docs, log, doc, collection: coll, setDown(v) { down = v; if (!v) fire(); }, fire };
});
