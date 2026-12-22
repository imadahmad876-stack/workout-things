// The first screen on an iPhone in Safari, in another browser, and opened from the Home Screen. node install.js w h [dark]
const { open } = require('./wk.js'), serve = require('../serve.js'), out = require('os').tmpdir() + '/jump-coach-tests/', [w = 393, h = 852, dark] = process.argv.slice(2), tag = `in-${w}${dark ? 'd' : ''}`;
const say = (n, ok, x = '') => { console.log(`${ok ? 'ok  ' : 'FAIL'} ${tag} ${n}${x ? ' ' + x : ''}`); if (!ok) process.exitCode = 1; };
(async () => {
  const S = await serve({ before: `window.__errs=[];addEventListener('error',e=>__errs.push(e.message+' '+(e.filename||'')+':'+e.lineno));addEventListener('unhandledrejection',e=>__errs.push('promise '+(e.reason&&e.reason.message||e.reason)));addEventListener('securitypolicyviolation',e=>__errs.push('CSP '+e.violatedDirective+' '+e.blockedURI));Object.defineProperty(navigator,'standalone',{value:false,configurable:true});${dark ? "document.documentElement.dataset.theme='dark';" : ''}` });
  const p = await open({ w: +w, h: +h, dark: !!dark }); await p.rect({ width: +w, height: +h });
  try {
    await p.goto(S.url); await p.sleep(900); await p.shot(`${out}${tag}-1.png`); const t = await p.text();
    say('install screen first', /Put the coach on your Home Screen/.test(t) && /Tap Share/.test(t) && !/Set up your plan\n/.test(t)); say('no copy-link step in Safari', !/Copy the link/.test(t), (await p.js(function () { return navigator.userAgent; })).slice(-60));
    await p.js(function () { const m = document.querySelector('main'); m.scrollTop = 1e5; }); await p.sleep(200); await p.shot(`${out}${tag}-2.png`);
    await p.tap('Use it here instead'); await p.sleep(500); say('carries on in the browser', /Set up your plan/.test(await p.text())); await p.shot(`${out}${tag}-3.png`);
    await p.reload(); await p.sleep(700); say('remembers that choice', /Set up your plan/.test(await p.text()) && !/Put the coach on/.test(await p.text()));
    await p.tap('Look around with sample numbers'); await p.sleep(500); await p.js(function () { location.hash = 'setup'; }); await p.sleep(500); say('sample: no add button', !/Add to your Home Screen/.test(await p.text()));
    console.log('errors', JSON.stringify(await p.js(function () { return window.__errs; })));
  } catch (e) { say('ran', false, e.message.slice(0, 600)); }
  await p.close(); await S.stop();
})();
