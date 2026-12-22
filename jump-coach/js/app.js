/* The page itself: tabs, sheets, messages, and starting up. */
(function (root) {
  'use strict';
  const J = root.JFC, { html, render, useState, useEffect, useRef } = root.htmPreact, E = J.engine, { Icon, Danger, Sheet, useStore } = J.ui, V = J.views, G = J.progress;
  let box = null; try { box = root.localStorage; box.getItem('x'); } catch (e) { box = { getItem: () => null, setItem() { throw e; } }; }
  J.store = J.makeStore({ engine: E, storage: box, claude: root.claude, alone: J.solo });

  const TABS = [['today', 'Today', 'today'], ['plan', 'Plan', 'plan'], ['drills', 'Drills', 'drills'], ['test', 'Tests', 'test'], ['progress', 'Progress', 'progress'], ['coach', 'Coach', 'coach']], VIEWS = { today: V.Today, plan: V.Plan, drills: V.Drills, test: V.Tests, progress: G.Progress, coach: G.Coach, setup: V.Settings };
  const here = () => { const h = location.hash.slice(1); return VIEWS[h] ? h : 'today'; };
  J.go = r => { if (here() === r) root.dispatchEvent(new Event('hashchange')); else location.hash = r; };

  /* ---------- sheets ---------- */
  let sheet = null, showSheet = () => {}, n = 0;
  J.sheet = () => sheet;
  J.open = (name, props = {}) => { sheet = { name, props, key: ++n, back: props.back || null }; showSheet(sheet); };
  J.close = () => { sheet = sheet && sheet.back ? { ...sheet.back, key: ++n } : null; showSheet(sheet); };
  // Starting over a half-done session asks first.
  J.start = s => { const d = J.draft.get('session'), going = d && d.s && Object.values(d.done || {}).some(Boolean) && Date.now() - d.at < 14 * 36e5, same = going && d.s.key === s.key && d.s.name === s.name; J.open(going && !same ? 'swap' : 'player', same ? {} : { session: s }); };
  J.peek = meta => { const D = V.derive(J.store.get(), E.iso()), s = meta.date === E.iso() ? D.make(meta) : { ...J.plan.session(D.p, meta, D.link), sports: D.p.sports, changes: [] }; if (s.type === 'T') J.open('testday', { s }); else J.open('preview', { s }); };
  function Swap({ session, onClose }) { const d = J.draft.get('session'); return html`<${Sheet} title="You have a session going" onClose=${onClose} foot=${html`<button class="btn" onClick=${() => J.open('player', { session })}>Start new</button><button class="btn main" onClick=${() => J.open('player', {})}>Finish the old one</button>`}><p>${d.s.name} is half done. Starting a new session throws it away.</p></${Sheet}>`; }
  function TestDay({ s, onClose }) { const T = J.library.TESTS; return html`<${Sheet} title="Test day" onClose=${onClose}><p class="lead">${J.ui.nameDay(s.date, E.iso())}, week ${s.week}. Warm up, then do these fresh.</p><ul class="list">${s.tests.map(id => html`<li><button onClick=${() => J.open('test', { id })}><${J.figure.Thumb} ex=${J.library.EX[T[id].pic]} /><div><b>${T[id].name}</b><span>${T[id].blurb}</span></div><${Icon} n="next" size=${20} /></button></li>`)}</ul></${Sheet}>`; }
  const SHEETS = { test: J.measure.Recorder, checkin: V.Checkin, game: J.session.Game, player: J.session.Player, preview: J.session.Preview, drill: J.session.Drill, import: G.Import, sources: G.Sources, restart: V.Restart, swap: Swap, testday: TestDay, backup: J.backup.Backup, ...(J.home ? { addhome: J.home.AddSheet } : {}), ...(J.garmin ? { garmin: J.garmin.Connect } : {}) };

  /* ---------- short messages ---------- */
  let showToast = () => {}; J.toast = text => showToast(text);
  function Toast() { const [t, set] = useState(null); showToast = text => set({ text, k: Date.now() }); useEffect(() => { if (!t) return; const id = setTimeout(() => set(null), 4500); return () => clearTimeout(id); }, [t]); return html`<div class="toast-wrap" role="status">${t && html`<p class="toast" key=${t.k}>${t.text}</p>`}</div>`; }

  /* ---------- the page ---------- */
  function Waiting() { const S = useStore(); return html`<section class="band wall-band wait"><div class="in"><h1>${S.sync === 'waiting' ? 'Can’t reach your saved plan yet' : 'Opening your plan'}</h1><p>${S.sync === 'waiting' ? 'Still trying. If this is your first visit, you can start now. If a saved plan turns up, it takes over.' : 'One moment.'}</p>${S.sync === 'waiting' && html`<button class="btn main" onClick=${() => J.skipWait(true)}>Start on this device</button>`}</div></section>`; }
  function Tools() { const S = useStore(), has = !!S.profile; return html`${J.backupDue(S) ? html`<button class="btn small quiet" onClick=${() => J.open('backup')}>Back up</button>` : S.waiting > 0 && S.sync === 'waiting' ? html`<span class="sync">Not saved yet</span>` : S.sync === 'local' && has && !S.sample && !J.solo ? html`<span class="sync">On this device only</span>` : ''}${has && html`<a class="round" href="#setup" aria-label="Your setup"><${Icon} n="gear" /></a>`}`; }
  function App() {
    const S = useStore(), [route, setRoute] = useState(here()), [sh, setSh] = useState(sheet), [skip, setSkip] = useState(false), [home, setHome] = useState(!!J.home && J.home.needed()), main = useRef(null); showSheet = setSh; J.skipWait = setSkip;
    useEffect(() => { const f = () => { setRoute(here()); if (main.current) main.current.scrollTop = 0; }; root.addEventListener('hashchange', f); return () => root.removeEventListener('hashchange', f); }, []);
    useEffect(() => J.store.onNote(J.toast), []);
    const View = VIEWS[route], S1 = sh && SHEETS[sh.name], ready = S.loaded || skip, H = home && !S.profile ? J.home.Install : null;
    return html`${S.sample && html`<div class="strip"><span>Sample numbers, not yours</span><button class="btn small" onClick=${() => { J.store.stopSample(); J.go('today'); }}>Leave</button></div>`}
      <main ref=${main} id="main" tabindex="-1">${H ? html`<${H} onStay=${() => setHome(false)} />` : !ready ? html`<${Waiting} />` : !S.profile ? html`<${V.Welcome} />` : html`<${View} key=${route + S.sample} />`}</main>
      ${S.profile && html`<nav class="tabs" aria-label="Main">${TABS.map(([id, name, icon]) => html`<a href=${'#' + id} aria-current=${route === id ? 'page' : null}><${Icon} n=${icon} size=${24} /><span>${name}</span></a>`)}</nav>`}
      ${S1 && html`<${S1} key=${sh.key} ...${sh.props} onClose=${J.close} />`}<${Toast} />`;
  }
  function start(state) {
    if (state && state.sheet && state.sheet.name === 'player') sheet = { name: 'player', props: {}, key: ++n, back: null };
    const el = document.getElementById('app'); el.textContent = ''; render(html`<${App} />`, el); render(html`<${Tools} />`, document.getElementById('tools'));
    J.store.connect(); root.addEventListener('pagehide', () => J.store.flushCopy()); document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') J.store.flushCopy(); });
    root.addEventListener('storage', e => { if (e.key === 'jfc.v1') J.store.reload(); }); // the same app open twice
  }
  const hot = root.claude && root.claude.hot; if (hot && hot.snapshot) hot.snapshot(() => ({ sheet: sheet && { name: sheet.name } }));
  if (hot && hot.ready) hot.ready(start); else start(hot && hot.data);
})(window);
