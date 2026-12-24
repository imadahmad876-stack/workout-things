import { AFTER, BEFORE, RECITERS, RECORDINGS, SURAHS } from './data.js';
import { HIGH, METHODS, PRAYERS, around, methodFor, reminder, timesFor } from './times.js';
import { isOn, newKeys, possible, refused, turnOff, turnOn } from './notify.js';
import { Player, chapters } from './player.js';

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const el = (tag, props = {}, ...kids) => { const e = Object.assign(document.createElement(tag), props); e.append(...kids); return e; };
const cap = s => s[0].toUpperCase() + s.slice(1), KEY = 'adhan.v1';
const SLOTS = { adhan: 'Adhan', adhan_fajr: 'Fajr adhan', dua: 'Dua after the adhan' }, MODES = { full: 'Full adhan', takbir: 'Opening takbir', silent: 'Silent' };

/* ---------- what this phone remembers ---------- */
const fresh = () => ({ lat: null, lon: null, method: methodFor(Intl.DateTimeFormat().resolvedOptions().timeZone), asr: 'earlier', high: 'MiddleOfTheNight', prayers: Object.fromEntries(PRAYERS.map(p => [p, { mode: 'full', offset: 0 }])), dua: true, pick: {}, hub: '', reciter: RECITERS[0][0], after: 'on', place: null, notify: null });
const S = fresh();
try { const old = JSON.parse(localStorage.getItem(KEY)); if (old) { for (const p of PRAYERS) Object.assign(S.prayers[p], old.prayers?.[p]); Object.assign(S, old, { prayers: S.prayers }); if (!METHODS[S.method]) S.method = fresh().method; if (!HIGH[S.high]) S.high = fresh().high; } } catch (e) { /* unreadable: start again */ }
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('This phone would not save that.'); } };
const ready = () => Number.isFinite(S.lat) && Number.isFinite(S.lon);

let toastTimer; function toast(t) { $('#toast').textContent = t; $('#toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => $('#toast').classList.remove('on'), 4000); }
const clockTime = d => new Intl.DateTimeFormat([], { hour: 'numeric', minute: '2-digit' }).format(d);
const span = ms => { const m = Math.max(1, Math.ceil(ms / 6e4)), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : `${m} min`; };
const mins = s => !Number.isFinite(s) ? '' : `${Math.floor(s / 3600) ? Math.floor(s / 3600) + ':' + String(Math.floor(s / 60) % 60).padStart(2, '0') : Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;

/* ---------- sound ---------- */
const audio = $('#audio'), player = new Player(audio);
const inSlot = slot => RECORDINGS.filter(r => r.slot === slot), chosen = slot => inSlot(slot).find(r => r.id === S.pick[slot]) || inSlot(slot)[0];
const adhanFor = prayer => chosen(prayer === 'fajr' ? 'adhan_fajr' : 'adhan');
const part = (r, more) => ({ title: `${SLOTS[r.slot]}`, by: r.title, url: r.url, start: r.start, end: r.end, ...more });
const ICON = { play: 'M5 3l12 7-12 7z', pause: 'M4 3h4v14H4zM12 3h4v14h-4z', stop: 'M4 4h12v12H4z' };
function icon(b, name, label) { if (b.dataset.icon !== name) { b.dataset.icon = name; b.innerHTML = `<svg class="solid" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true"><path d="${ICON[name]}"/></svg>`; } b.setAttribute('aria-label', label); }
player.addEventListener('failed', e => toast(e.detail));

function drawSound() {
  const n = player.now, p = player.part, q = n?.kind === 'quran';
  document.body.classList.toggle('sound', !!n); $('#bar').hidden = !n; $('#qnow').hidden = !q;
  if (n) { icon($('#bartoggle'), player.playing ? 'pause' : 'play', player.playing ? 'Pause' : 'Play'); $('#bartitle').textContent = p.title; $('#barsub').textContent = p.by; }
  if (q) { $('#qwhat').textContent = player.playing ? 'Playing' : 'Paused'; $('#qname').textContent = p.title; $('#qtoggle').textContent = player.playing ? 'Pause' : 'Play'; }
  $('#resume').hidden = q || !S.place; if (S.place) $('#resumewhat').textContent = `${SURAHS[S.place.surah - 1][0]}, ${mins(S.place.time)}`;
  $$('#surahs button').forEach(b => b.setAttribute('aria-current', String(!!q && +b.dataset.n === n.at + 1)));
  $$('.pick .play').forEach(b => { const on = n?.id === b.dataset.id; icon(b, on ? 'stop' : 'play', on ? 'Stop' : `Listen to ${b.dataset.title}`); });
  $('#cstop').hidden = !n; drawTime();
}
let sliding = false, placed = 0;
function drawTime() {
  if (player.now?.kind !== 'quran') return; const len = audio.duration, t = player.seek || audio.currentTime;
  $('#qat').textContent = mins(t); $('#qlen').textContent = mins(len); if (Number.isFinite(len)) $('#seek').max = Math.floor(len); if (!sliding) $('#seek').value = Math.floor(t);
}
function remember(force) { if (player.now?.kind !== 'quran' || player.seek || (!force && Date.now() - placed < 5000)) return; placed = Date.now(); S.place = { surah: player.now.at + 1, time: Math.floor(audio.currentTime) }; save(); }
player.addEventListener('change', drawSound); player.addEventListener('time', () => { drawTime(); remember(); });
audio.addEventListener('pause', () => remember(true)); addEventListener('pagehide', () => remember(true));
$('#seek').oninput = () => { sliding = true; $('#qat').textContent = mins(+$('#seek').value); };
$('#seek').onchange = () => { sliding = false; audio.currentTime = +$('#seek').value; };
$('#bartoggle').onclick = () => player.toggle(); $('#barstop').onclick = () => { remember(true); player.stop(); };
$$('[data-do]').forEach(b => b.onclick = () => { if (b.dataset.do === 'stop') remember(true); player[b.dataset.do](); });
// AirPlay on iPhone, Chromecast in Chrome on Android. Shown only when the phone sees a speaker.
if (audio.webkitShowPlaybackTargetPicker) { audio.addEventListener('webkitplaybacktargetavailabilitychanged', e => { $('#cast').hidden = e.availability !== 'available'; }); $('#cast').onclick = () => audio.webkitShowPlaybackTargetPicker(); }
else if (audio.remote) { audio.remote.watchAvailability(ok => { $('#cast').hidden = !ok; }).catch(() => {}); $('#cast').onclick = () => audio.remote.prompt().catch(() => {}); }

/* ---------- today ---------- */
let near = null;
function drawToday() {
  const now = new Date(), set = ready(), t = set && timesFor(S, now); near = t ? around(S, now) : null;
  $('#where').hidden = !!t; $('#wherehead').textContent = set ? 'No times for this place' : 'Where are you?'; $('#wherenote').textContent = set ? 'The sun does not rise or set there at the moment, so the times can’t be worked out. Ask your local masjid.' : 'Prayer times depend on your place. It stays on this phone.';
  for (const id of ['#next', '#line', '#list', '#clockcard']) $(id).hidden = !near?.next;
  if (!near?.next) return;
  const { last, next } = near, justIn = last && now - last.at < 30 * 6e4;
  $('#nextname').textContent = `Next: ${cap(next.name)}`; $('#nexttime').textContent = clockTime(next.at); $('#nextin').textContent = `In ${span(next.at - now)}`;
  const which = (justIn ? last : next).name; $('#hearadhan').textContent = which === 'fajr' ? 'Play the Fajr adhan' : 'Play the adhan'; $('#hearadhan').dataset.prayer = which;
  const r = lineNow(now); $('#linehead').textContent = r.head; $('#linetext').textContent = r.text; $('#linesource').textContent = r.source;
  $('#date').textContent = new Intl.DateTimeFormat([], { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
  $('#times').replaceChildren(...['fajr', 'sunrise', 'dhuhr', 'asr', 'maghrib', 'isha'].map(k => el('div', { className: next.name === k && +next.at === +t[k] ? 'next' : '' }, el('span', { textContent: cap(k) }), el('span', { textContent: clockTime(t[k]) }))));
}
function lineNow(now) { const { last, next } = near; return last && now - last.at < 45 * 6e4 ? { head: 'Good character', ...reminder(AFTER, last.name, last.at) } : { head: `Before ${cap(next.name)}`, ...reminder(BEFORE, next.name, next.at) }; }
$('#hearadhan').onclick = e => player.play('adhan', [part(adhanFor(e.currentTarget.dataset.prayer))]);
$('#heardua').onclick = () => player.play('adhan', [part(chosen('dua'))]);

function locate() {
  if (!navigator.geolocation) return toast('This phone does not share its location. Type it in instead.');
  toast('Finding you…');
  navigator.geolocation.getCurrentPosition(p => { S.lat = +p.coords.latitude.toFixed(3); S.lon = +p.coords.longitude.toFixed(3); save(); fillForm(); drawToday(); toast('Location saved on this phone'); },
    e => toast(e.code === 1 ? 'Location is turned off for this app. Allow it in your phone’s settings, or type it in.' : 'Your phone could not find its location. Try again, or type it in.'), { timeout: 15000, maximumAge: 6e5 });
}
$$('[data-locate]').forEach(b => b.onclick = locate); $('#byhand').onclick = () => { show('settings'); const f = $('[data-set=lat]'); f.scrollIntoView({ block: 'center' }); f.focus(); };

/* ---------- the hub at home ---------- */
function hubAddress(text) {
  let t = text.trim(); if (!t) return ''; if (!/^https?:\/\//i.test(t)) t = 'http://' + t;
  let u; try { u = new URL(t); } catch (e) { return null; } if (!/^https?:$/.test(u.protocol) || !u.hostname) return null;
  if (u.protocol === 'http:' && !u.port && /^[\d.]+$/.test(u.hostname)) u.port = '8080'; return u.origin + '/';
}
function drawHub() {
  $('#hubnote').textContent = S.hub ? 'Opens your Adhan Hub. Works on your home Wi-Fi.' : 'Have an Adhan Hub? Add its address once and its speaker controls open from here.';
  $('#hubgo').replaceChildren(S.hub ? el('a', { className: 'button main', href: S.hub, target: '_blank', rel: 'noopener', textContent: 'Open speaker controls' }) : el('button', { textContent: 'Add the address', onclick: () => { show('settings'); $('#hub').scrollIntoView({ block: 'center' }); $('#hub').focus(); } }));
  if (S.hub && !S.notify && possible()) $('#hubgo').append(' ', el('button', { textContent: 'Turn on notifications', onclick: () => { show('settings'); $('#notify').scrollIntoView({ block: 'center' }); } }));
}
$('#hub').onchange = () => { const a = hubAddress($('#hub').value); if (a === null) return toast('That address does not look right. Example: 192.168.1.20:8080'); S.hub = a; $('#hub').value = a.replace(/\/$/, ''); save(); drawHub(); drawNotify(); toast(a ? 'Saved on this phone' : 'Address removed'); };

/* ---------- notifications, sent by the hub ----------
   The hub's page has a plain address, which this app may not talk to by itself. So a link carries what the hub needs, and the hub asks before it starts. */
const installed = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
const device = /iPhone/.test(navigator.userAgent) ? 'iPhone' : /iPad/.test(navigator.userAgent) ? 'iPad' : /Android/.test(navigator.userAgent) ? 'Android phone' : 'Computer';
let working = false;
async function drawNotify() {
  const say = (t, ...buttons) => { $('#notenote').textContent = t; $('#notego').replaceChildren(...buttons); }, button = (t, f, main) => el('button', { className: main ? 'main' : '', textContent: t, onclick: f });
  if (!possible()) return say(device === 'iPhone' && !installed ? 'Open this app from your Home Screen to turn these on.' : 'This phone or browser does not offer notifications to web apps. An iPhone needs iOS 16.4 or newer.');
  if (!S.hub) return say('Your Adhan Hub can tell this phone when each prayer comes in, also when the app is closed. Add its address above first.');
  if (refused()) return say(`Notifications are turned off for this app. Allow them in your phone’s settings${device === 'iPhone' ? ', under Notifications, Adhan' : ''}, then come back.`);
  const on = await isOn(), n = S.notify;
  if (!on || !n?.code) return say(n?.code ? 'Notifications stopped working on this phone. Turn them on again.' : 'Your Adhan Hub can tell this phone when each prayer comes in, also when the app is closed. Do this at home, on your own Wi-Fi.', button('Turn on notifications', begin, true));
  const link = (t, main) => el('a', { className: 'button' + (main ? ' main' : ''), href: `${S.hub}#phone=${n.code}`, target: '_blank', rel: 'noopener', textContent: t, onclick: () => { n.sent = true; save(); setTimeout(drawNotify, 1000); } });
  const copy = button('Copy the code', () => navigator.clipboard.writeText(n.code).then(() => toast('Copied. Paste it on the hub under Settings, Phones.'), () => toast('This phone would not copy it.')));
  const off = button('Turn off', async () => { await turnOff(); S.notify = null; save(); drawHub(); drawNotify(); toast('Notifications are off'); });
  n.sent ? say('This phone is ready. If the test notification arrived, you are done. Choose prayers on the hub, under Settings, Phones.', link('Connect again'), copy, off) : say('One step left: tell your hub about this phone. Its page opens and asks you to confirm. If it does not ask, the hub needs its update first.', link('Finish on your hub', true), copy, off);
}
let keys = null; if (possible()) newKeys().then(k => { keys = k; }, () => {});
async function begin() {
  if (working || !keys) return; working = true;
  try { const code = await turnOn({ ...keys, id: S.notify?.id || keys.id }, device); if (code) { S.notify = { id: S.notify?.id || keys.id, code, sent: false }; save(); drawHub(); } else toast('Without your permission the phone will not show them.'); }
  catch (e) { toast(navigator.onLine === false ? 'This needs a signal.' : 'The phone could not turn notifications on. Try again.'); }
  finally { working = false; } drawNotify();
}

/* ---------- Quran ---------- */
const links = {}, quiet = () => {};
const linksFor = id => links[id] ||= chapters(id).catch(e => { delete links[id]; throw e; });
async function playSurah(n, from = 0) {
  player.unlock(); // while the tap still counts
  let l; try { l = await linksFor(S.reciter); } catch (e) { return toast(e instanceof TypeError ? 'No signal. Recitations stream from Quran.com.' : e.message); }
  const by = RECITERS.find(r => r[0] === S.reciter)?.[1] || '', list = SURAHS.map((s, i) => ({ title: s[0], by, url: l[i + 1] }));
  player.play('quran', list, { at: n - 1, from, after: i => S.after === 'again' ? i : S.after === 'on' ? i + 1 : null });
}
const plain = t => t.toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '');
function drawSurahs() {
  const t = plain($('#find').value);
  const rows = SURAHS.map((s, i) => [i + 1, ...s]).filter(([n, name, , meaning]) => !t || String(n) === t || plain(name).includes(t) || plain(meaning).includes(t));
  $('#surahs').replaceChildren(...rows.map(([n, name, arabic, meaning, verses]) => { const b = el('button', { type: 'button', onclick: () => playSurah(n) }, el('span', { className: 'n', textContent: n }), el('span', {}, el('span', { className: 't', textContent: name }), el('span', { className: 'soft', textContent: `${meaning}, ${verses} verses` })), el('span', { className: 'a', lang: 'ar', dir: 'rtl', textContent: arabic })); b.dataset.n = n; return b; }));
  if (!rows.length) $('#surahs').append(el('p', { className: 'soft', textContent: 'No surah by that name.' })); drawSound();
}
$('#find').oninput = drawSurahs; $('#resumego').onclick = () => playSurah(S.place.surah, S.place.time);
$('#reciter').replaceChildren(...RECITERS.map(([id, name]) => el('option', { value: id, textContent: name }))); if (!RECITERS.some(r => r[0] === S.reciter)) S.reciter = RECITERS[0][0]; $('#reciter').value = S.reciter; $('#after').value = S.after;
$('#reciter').onchange = () => { S.reciter = +$('#reciter').value; save(); const n = player.now; if (n?.kind === 'quran') playSurah(n.at + 1); else linksFor(S.reciter).catch(quiet); };
$('#after').onchange = () => { S.after = $('#after').value; save(); };
$('#sleep').onchange = () => { const m = +$('#sleep').value; player.sleepAt = m ? Date.now() + m * 6e4 : 0; toast(m ? `The recitation stops in ${m === 60 ? '1 hour' : m + ' minutes'}` : 'Sleep timer off'); };
audio.addEventListener('pause', () => { if (!player.sleepAt) $('#sleep').value = '0'; });

/* ---------- settings ---------- */
function drawSlots() {
  $('#slots').replaceChildren(...Object.entries(SLOTS).map(([slot, label]) => {
    const small = el('small', { textContent: chosen(slot).title });
    return el('details', {}, el('summary', {}, label, small), el('div', {}, ...inSlot(slot).map(r => {
      const pick = el('input', { type: 'radio', name: slot, checked: chosen(slot) === r, onchange: () => { S.pick[slot] = r.id; save(); small.textContent = r.title; toast('Saved'); } });
      const play = el('button', { type: 'button', className: 'play', onclick: () => player.now?.id === r.id ? player.stop() : player.play('sample', [part(r)], { id: r.id }) }); play.dataset.id = r.id; play.dataset.title = r.title;
      return el('div', { className: 'row pick' }, el('label', { className: 'c grow' }, pick, el('div', {}, el('div', { textContent: r.title }), el('div', { className: 'soft' }, `${r.by} · ${mins(r.end - r.start)} · `, el('a', { href: r.page, target: '_blank', rel: 'noopener', textContent: 'Source' })))), play);
    })));
  }));
}
function drawPrayers() {
  $('#prayers').replaceChildren(...PRAYERS.map(p => { const c = S.prayers[p];
    const mode = el('select', { ariaLabel: `${cap(p)}: what to play`, onchange: () => { c.mode = mode.value; save(); } }, ...Object.entries(MODES).map(([v, t]) => el('option', { value: v, textContent: t }))); mode.value = c.mode;
    const off = el('select', { ariaLabel: `${cap(p)}: minutes to add`, onchange: () => { c.offset = +off.value; save(); drawToday(); } }, ...Array.from({ length: 121 }, (_, i) => i - 60).map(m => el('option', { value: m, textContent: m ? `${m > 0 ? '+' : '−'}${Math.abs(m)} min` : '0 min' }))); off.value = c.offset;
    return el('div', { className: 'prayer' }, el('strong', { textContent: cap(p) }), mode, off); }));
}
for (const [k, o] of [['method', METHODS], ['high', HIGH]]) $(`[data-set=${k}]`).replaceChildren(...Object.entries(o).map(([v, t]) => el('option', { value: v, textContent: t })));
function fillForm() { $$('[data-set]').forEach(f => { f.value = S[f.dataset.set] ?? ''; }); $('#hub').value = S.hub.replace(/\/$/, ''); $('#dua').checked = S.dua; }
$$('[data-set]').forEach(f => f.onchange = () => { const k = f.dataset.set; if (!f.checkValidity()) return toast('That number is out of range.'); S[k] = f.type === 'number' ? (f.value === '' ? null : +f.value) : f.value; save(); drawToday(); });
$('#dua').onchange = () => { S.dua = $('#dua').checked; save(); };

/* ---------- the adhan clock ---------- */
let lock = null, armed = null, clockOn = false;
async function stayAwake() { if (!clockOn || document.hidden || !navigator.wakeLock) return; try { lock = await navigator.wakeLock.request('screen'); $('#cnote').textContent = 'Keep the phone plugged in and turned up.'; } catch (e) { cantStay(); } }
const cantStay = () => { $('#cnote').textContent = 'Set your phone not to lock by itself while you use this, and keep it plugged in and turned up.'; };
function ring(prayer) {
  const { mode } = S.prayers[prayer], a = adhanFor(prayer); if (mode === 'silent') return;
  player.interrupt('adhan', mode === 'takbir' ? [part(a, { end: a.takbir })] : [part(a, { title: `${cap(prayer)} adhan` }), ...(S.dua ? [part(chosen('dua'))] : [])]);
}
$('#startclock').onclick = () => { player.unlock(); clockOn = true; armed = near.next; $('#clock').hidden = false; document.body.style.overflow = 'hidden'; cantStay(); stayAwake(); drawClock(new Date()); $('#cleave').focus(); };
$('#cleave').onclick = () => { clockOn = false; armed = null; lock?.release().catch(quiet); lock = null; $('#clock').hidden = true; document.body.style.overflow = ''; $('#startclock').focus(); };
$('#cstop').onclick = () => player.stop();
function drawClock(now) { $('#cnow').textContent = clockTime(now).replace(/\s?[AP]M$/i, ''); $('#cnext').textContent = near.next ? `${cap(near.next.name)} at ${clockTime(near.next.at)}, in ${span(near.next.at - now)}` : ''; $('#cline').textContent = lineNow(now).text; }

let minute = '';
function tick() {
  const now = new Date();
  if (clockOn && armed && now >= armed.at) { const due = armed; near = around(S, now); armed = near.next; if (now - due.at < 2 * 6e4) ring(due.name); } // later than that, the phone was asleep
  const m = `${now.getHours()}:${now.getMinutes()}`; if (m !== minute || (near?.next && now >= near.next.at)) { minute = m; drawToday(); if (clockOn) drawClock(now); }
}
setInterval(tick, 1000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { minute = ''; tick(); stayAwake(); drawNotify(); } else remember(true); });

/* ---------- moving around, installing ---------- */
function show(tab) { $$('[data-tab]').forEach(x => { x.toggleAttribute('aria-current', false); if (x.dataset.tab === tab) x.setAttribute('aria-current', 'page'); $('#' + x.dataset.tab).hidden = x.dataset.tab !== tab; }); if (tab === 'quran') linksFor(S.reciter).catch(quiet); scrollTo(0, 0); }
$$('[data-tab]').forEach(b => b.onclick = () => show(b.dataset.tab));
if (navigator.standalone === false && navigator.maxTouchPoints) { $('#install').hidden = false; $('#install').append(el('h2', { textContent: 'Put it on your Home Screen first' }), el('ol', {}, el('li', { textContent: 'Tap the Share button in Safari. In newer versions it is behind the ••• button.' }), el('li', { textContent: 'Scroll down and tap Add to Home Screen.' }), el('li', { textContent: 'Open Adhan from your Home Screen and set it up there.' })), el('p', { className: 'soft', textContent: 'It then opens full screen, and the prayer times work without signal.' })); }
addEventListener('beforeinstallprompt', e => { e.preventDefault(); if (installed) return; $('#install').hidden = false; $('#install').replaceChildren(el('div', { className: 'row' }, el('h2', { className: 'grow', textContent: 'Install Adhan on this phone' }), el('button', { className: 'main', textContent: 'Install', onclick: () => { e.prompt(); $('#install').hidden = true; } }))); });
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(quiet);

drawSlots(); drawPrayers(); fillForm(); drawHub(); drawNotify(); drawSurahs(); tick();
