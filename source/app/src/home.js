/* Only in the Home Screen app: getting it onto the Home Screen, working without signal, and picking up new versions. */
(function (root) {
  'use strict';
  const J = root.JFC, { html, useState } = root.htmPreact, { Icon, Sheet } = J.ui, nav = root.navigator;

  /* ---------- on the Home Screen yet? ----------
     iPhones and iPads say so themselves. Anywhere else there is nothing to explain, so the coach just starts. */
  const shown = () => !!root.matchMedia && root.matchMedia('(display-mode: standalone)').matches, inBrowser = () => nav.standalone === false && !shown(), installed = () => nav.standalone === true || shown();
  const safari = /Safari\//.test(nav.userAgent) && !/CriOS|FxiOS|EdgiOS|OPiOS|OPT\/|GSA\/|DuckDuckGo|YaBrowser|Brave/.test(nav.userAgent);

  const Pip = ({ n }) => html`<span class="pip" aria-hidden="true"><${Icon} n=${n} size=${26} /></span>`;
  function Steps({ last }) {
    const [did, set] = useState(''), copy = async () => { try { await nav.clipboard.writeText(location.href.split('#')[0]); set('yes'); } catch (e) { set('no'); } };
    return html`<ol class="add-steps">
      ${!safari && html`<li><${Pip} n="copy" /><div><b>Open this page in Safari</b><small>${did === 'no' ? 'Copy the address at the top of this page, then paste it into Safari.' : 'Copy the link, then paste it where Safari shows the web address.'}</small><button class="btn" onClick=${copy}>${did === 'yes' ? 'Copied' : 'Copy the link'}</button></div></li>`}
      <li><${Pip} n="share" /><div><b>Tap Share</b><small>Can’t see it? Tap ••• next to the web address first.</small></div></li>
      <li><${Pip} n="addsq" /><div><b>Scroll down and tap Add to Home Screen</b><small>Not in the list? Tap Edit Actions at the end and add it.</small></div></li>
      <li><${Pip} n="check" /><div><b>Tap Add</b><small>Leave Open as Web App switched on.</small></div></li>
      <li><span class="pip app" aria-hidden="true"><img src="icons/icon-180.png" alt="" /></span><div><b>Open Jump Coach from your Home Screen</b><small>${last}</small></div></li></ol>`;
  }
  // The first thing anyone sees in Safari: set up in the wrong place and the plan is stuck there.
  const Install = ({ onStay }) => html`<section class="band wall-band"><div class="in add-top"><h1>Put the coach on your Home Screen</h1><p>It opens full screen like any other app, and works without signal.</p></div></section>
    <section class="band plain"><div class="in"><${Steps} last="Set up your plan there. The app can’t see anything you save in Safari." /><button class="btn" onClick=${() => { J.draft.set('stay', true); onStay(); }}>Use it here instead</button></div></section>`;
  // The same steps later on, for someone who started in Safari and has records to bring along.
  const AddSheet = ({ onClose }) => html`<${Sheet} title="Add to your Home Screen" onClose=${onClose}><p>The app can’t see what you saved here, so take a backup with you.</p><button class="btn main" onClick=${() => J.open('backup', { back: { name: 'addhome', props: {} } })}>Save a backup</button><${Steps} last="Tap Restore a backup, then pick your file." /></${Sheet}>`;
  J.home = { inBrowser, needed: () => inBrowser() && !J.draft.get('stay'), Install, AddSheet };

  // Ask the phone not to clear the records when it runs short of space.
  if (installed() && nav.storage && nav.storage.persist) nav.storage.persist().catch(() => {});

  // An iPhone can leave the page pushed up after the keyboard closes.
  document.addEventListener('focusout', () => setTimeout(() => { const a = document.activeElement; if (!a || !/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)) root.scrollTo(0, 0); }, 80));

  /* ---------- working without signal, and new versions ----------
     A new version is fetched quietly and takes over when the app is opened again, never in the middle of something. */
  if (nav.serviceWorker) {
    let reg = null, going = false;
    const swap = () => { if (going || !reg || !reg.waiting || J.sheet() || !J.store.get().profile || location.hash === '#setup') return; going = true; J.store.flushCopy(); reg.waiting.postMessage('go'); };
    nav.serviceWorker.addEventListener('controllerchange', () => { if (going) location.reload(); });
    nav.serviceWorker.register('sw.js').then(r => { reg = r; swap(); }, () => { /* no offline copy this time: everything else still works */ });
    document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible' || !reg) return; swap(); reg.update().catch(() => {}); });
  }
})(window);
