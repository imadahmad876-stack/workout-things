// A small driver for WebKitGTK, the same engine family as Safari, through WebKitWebDriver.
const { spawn } = require('child_process'), fs = require('fs'), path = require('path');
const sleep = ms => new Promise(r => setTimeout(r, ms));
let nextPort = 5000 + (process.pid % 900) * 8, nextDisplay = 200 + (process.pid % 900) * 8; // eight of each, so runs side by side never share one
async function open({ w = 393, h = 852, scale = 1, dark = false, profile } = {}) {
  const port = nextPort++, display = ':' + nextDisplay++, home = profile || fs.mkdtempSync('/tmp/wk-');
  const xvfb = spawn('Xvfb', [display, '-screen', '0', `${w * scale}x${h * scale}x24`, '-nolisten', 'tcp'], { stdio: 'ignore' }); await sleep(700);
  const env = { ...process.env, DISPLAY: display, HOME: home, XDG_DATA_HOME: home + '/data', XDG_CACHE_HOME: home + '/cache', XDG_CONFIG_HOME: home + '/config', XDG_RUNTIME_DIR: home, GDK_SCALE: String(scale), GDK_BACKEND: 'x11', LIBGL_ALWAYS_SOFTWARE: '1', WEBKIT_DISABLE_COMPOSITING_MODE: '', WEBKIT_DISABLE_SANDBOX_THIS_IS_DANGEROUS: '1', NO_AT_BRIDGE: '1', WK_DATA: home, WK_W: String(w), WK_H: String(h), GTK_THEME: dark ? 'Adwaita:dark' : 'Adwaita', no_proxy: '127.0.0.1,localhost', NO_PROXY: '127.0.0.1,localhost' };
  delete env.HTTP_PROXY; delete env.HTTPS_PROXY; delete env.http_proxy; delete env.https_proxy;
  const log = []; const drv = spawn('WebKitWebDriver', ['--port=' + port], { env, detached: true, stdio: ['ignore', 'pipe', 'pipe'] }); drv.stdout.on('data', d => log.push(String(d))); drv.stderr.on('data', d => log.push(String(d)));
  const base = `http://127.0.0.1:${port}`, call = async (method, p, body) => { const r = await fetch(base + p, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }); const j = await r.json(); if (j.value && j.value.error) { const e = new Error(`${j.value.error}: ${j.value.message}`); e.code = j.value.error; throw e; } return j.value; };
  for (let i = 0; i < 40; i++) { try { await call('GET', '/status'); break; } catch (e) { await sleep(150); } }
  const s = await call('POST', '/session', { capabilities: { alwaysMatch: { 'webkitgtk:browserOptions': { ...(profile ? { binary: path.join(__dirname, 'host.py'), args: [] } : { binary: '/usr/lib/x86_64-linux-gnu/webkit2gtk-4.1/MiniBrowser', args: ['--automation', '--full-screen'] }) } } } });
  const id = s.sessionId, at = '/session/' + id;
  const js = (fn, ...args) => call('POST', at + '/execute/sync', { script: `return (${fn}).apply(null, arguments)`, args });
  const later = (fn, ...args) => call('POST', at + '/execute/async', { script: `const done = arguments[arguments.length - 1], a = [...arguments].slice(0, -1); Promise.resolve((${fn}).apply(null, a)).then(v => done({ v: v === undefined ? null : v }), e => done({ e: String(e && e.stack || e) }))`, args }).then(r => { if (r.e) throw new Error(r.e); return r.v; });
  const el = async (css) => { const v = await call('POST', at + '/element', { using: 'css selector', value: css }); return Object.values(v)[0]; };
  const page = {
    caps: s.capabilities, sid: id, rect: r => call('POST', at + '/window/rect', { x: 0, y: 0, ...r }), home, log, js, later, sleep,
    goto: url => call('POST', at + '/url', { url }), url: () => call('GET', at + '/url'), reload: () => call('POST', at + '/refresh', {}),
    shot: async file => { fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, Buffer.from(await call('GET', at + '/screenshot'), 'base64')); },
    click: async css => call('POST', `${at}/element/${await el(css)}/click`, {}),
    keys: async (css, text) => call('POST', `${at}/element/${await el(css)}/value`, { text }),
    // Finds something you could tap by what it says, and taps it with a real pointer.
    tap: async (text, { nth = 0, within = null, exact = false } = {}) => {
      const r = await js(function (text, nth, within, exact) {
        const dlg = [...document.querySelectorAll('dialog[open]')].pop(), root = within ? document.querySelector(within) : dlg || document.body, seen = e => { const r = e.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
        const list = [...root.querySelectorAll('button, a, label, summary, [role=button]')].filter(seen).filter(e => { const t = (e.getAttribute('aria-label') || e.textContent).replace(/\s+/g, ' ').trim(); return exact ? t === text : t.includes(text); });
        const e = list[nth]; if (!e) return { missing: true, have: [...root.querySelectorAll('button, a, label, summary')].filter(seen).map(e => (e.getAttribute('aria-label') || e.textContent).replace(/\s+/g, ' ').trim().slice(0, 40)).slice(0, 60) };
        e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: Math.round(b.left + b.width / 2), y: Math.round(b.top + b.height / 2) };
      }, text, nth, within, exact);
      if (r.missing) throw new Error(`Nothing says "${text}". There is: ${r.have.join(' | ')}`);
      await page.at(r.x, r.y);
    },
    at: (x, y) => call('POST', at + '/actions', { actions: [{ type: 'pointer', id: 'm', parameters: { pointerType: 'mouse' }, actions: [{ type: 'pointerMove', duration: 0, x, y }, { type: 'pointerDown', button: 0 }, { type: 'pause', duration: 30 }, { type: 'pointerUp', button: 0 }] }] }),
    text: () => js(function () { const d = [...document.querySelectorAll('dialog[open]')].pop(); return (d || document.body).innerText; }),
    wait: async (fn, ms = 8000, ...args) => { const t = Date.now(); let last; for (;;) { try { last = await js(fn, ...args); if (last) return last; } catch (e) { last = e.message; } if (Date.now() - t > ms) throw new Error('Waited too long for ' + String(fn).slice(0, 160) + ' last: ' + JSON.stringify(last)); await sleep(80); } },
    close: async ({ keep } = {}) => { await Promise.race([call('DELETE', at).catch(() => { /* already gone */ }), sleep(2500)]); if (profile) await sleep(500); try { process.kill(-drv.pid); } catch (e) { /* already gone */ } xvfb.kill(); await sleep(200); if (!keep && !profile) fs.rmSync(home, { recursive: true, force: true }); },
  };
  return page;
}
module.exports = { open, sleep };
