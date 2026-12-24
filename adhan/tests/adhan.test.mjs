import assert from 'node:assert/strict'; import fs from 'node:fs'; import path from 'node:path'; import test from 'node:test';
import { AFTER, BEFORE, RECITERS, RECORDINGS, SURAHS } from '../js/data.js'; import { newKeys, turnOn } from '../js/notify.js'; import { PRAYERS, around, reminder, timesFor } from '../js/times.js';
const HERE = path.join(import.meta.dirname, '..'), read = f => fs.readFileSync(path.join(HERE, f), 'utf8');
const prayers = Object.fromEntries(PRAYERS.map(p => [p, { offset: 0 }])), base = { lat: 40.713, lon: -74.006, method: 'NorthAmerica', asr: 'earlier', high: 'MiddleOfTheNight', prayers };

test('times match the Adhan Hub, which uses another library', () => {
  for (const x of JSON.parse(read('tests/times.json'))) { process.env.TZ = x.zone; const [y, m, d] = x.day.split('-').map(Number), t = timesFor({ ...x, prayers: { ...prayers, asr: { offset: x.off } } }, new Date(y, m - 1, d, 23, 30)); for (const k in x.t) assert.equal(+t[k] / 1000, Math.floor(x.t[k] / 60) * 60, `${x.zone} ${x.day} ${x.method} ${k}`); }
});
test('always finds the next prayer, across midnight and clock changes', () => {
  process.env.TZ = 'America/New_York';
  for (const start of ['2026-03-07T12:00:00', '2026-10-31T12:00:00', '2026-12-31T12:00:00']) { let before = null; for (let i = 0; i < 48 * 12; i++) { const now = new Date(+new Date(start) + i * 3e5), { last, next } = around(base, now); assert.ok(last.at <= now && next.at > now); assert.equal(PRAYERS[(PRAYERS.indexOf(last.name) + 1) % 5], next.name); assert.ok(next.at - last.at < 15 * 36e5); if (before) assert.ok(next.at >= before); before = next.at; } }
  process.env.TZ = 'Europe/Oslo'; const late = { ...base, lat: 59.91, lon: 10.75, method: 'MoonsightingCommittee' }, isha = timesFor(late, new Date(2026, 5, 20, 12)).isha; assert.equal(around(late, new Date(+isha - 6e4)).next.name, 'isha');
});
test('says so where the sun gives no answer', () => { process.env.TZ = 'Europe/Oslo'; assert.equal(timesFor({ ...base, lat: 78.2, lon: 15.6 }, new Date(2026, 5, 20, 12)), null); });
test('reminders fit the prayer and hold still all day', () => {
  for (let d = 1; d < 60; d++) for (const p of PRAYERS) for (const list of [BEFORE, AFTER]) { const a = reminder(list, p, new Date(2026, 0, d, 1)), b = reminder(list, p, new Date(2026, 0, d, 23)); assert.equal(a, b); assert.ok(a.text && a.source && (!a.prayers || a.prayers.includes(p))); }
});
test('every reminder gets its turn, and none comes twice running', () => {
  for (const list of [BEFORE, AFTER]) { let last = null; const heard = Object.fromEntries(PRAYERS.map(p => [p, []])); for (let d = 1; d <= 800; d++) for (const p of PRAYERS) { const r = reminder(list, p, new Date(2026, 0, d, 12)); assert.notEqual(r, last); assert.ok(!heard[p].slice(-14).includes(r), `${p} again within two weeks: ${r.source}`); last = r; heard[p].push(r); } for (const p of PRAYERS) assert.equal(new Set(heard[p]).size, list.filter(r => !r.prayers || r.prayers.includes(p)).length, p); }
});
test('recordings are complete and allowed by the page', () => {
  const media = /media-src ([^;]+)/.exec(read('index.html'))[1].split(' '); assert.equal(new Set(RECORDINGS.map(r => r.id)).size, RECORDINGS.length);
  for (const r of RECORDINGS) { assert.ok(media.includes(new URL(r.url).origin), r.url); assert.match(r.page, /^https:/); assert.ok(r.end > r.start && r.title && r.by); if (r.slot !== 'dua') assert.ok(r.takbir - r.start > 4 && r.takbir - r.start < 40, r.id); }
  assert.deepEqual(['adhan', 'adhan_fajr', 'dua'].map(s => RECORDINGS.filter(r => r.slot === s).length), [15, 4, 3]); assert.equal(SURAHS.length, 114); assert.equal(SURAHS.reduce((n, s) => n + s[3], 0), 6236); assert.equal(RECITERS.length, 14);
});
test('the hub gets everything it needs to reach this phone, and the keys belong together', async () => {
  const calls = [], b64 = (b, u) => Buffer.from(b).toString(u), old = { unsubscribe: async () => calls.push('old one ended') }, put = (k, value) => Object.defineProperty(globalThis, k, { value, configurable: true, writable: true });
  put('location', { href: 'https://example.org/adhan/' }); put('navigator', { serviceWorker: { ready: Promise.resolve({ pushManager: { getSubscription: async () => old, subscribe: async o => { calls.push(o); return { endpoint: 'https://web.push.apple.com/x', toJSON: () => ({ keys: { p256dh: 'P', auth: 'A' } }) }; } } }) } });
  const keys = await newKeys(); put('Notification', { requestPermission: async () => 'denied' }); assert.equal(await turnOn(keys, 'iPhone'), null); assert.equal(calls.length, 0);
  put('Notification', { requestPermission: async () => 'granted' }); const code = await turnOn(keys, 'My \u201Cphone\u201D'), card = JSON.parse(Buffer.from(code, 'base64url')); assert.match(code, /^[\w-]+$/); assert.equal(calls[0], 'old one ended'); assert.equal(calls[1].userVisibleOnly, true);
  assert.deepEqual({ ...card, key: '', id: '' }, { id: '', name: 'My \u201Cphone\u201D', endpoint: 'https://web.push.apple.com/x', p256dh: 'P', auth: 'A', key: '', site: 'https://example.org/adhan/' }); assert.match(card.id, /^phone-[a-z0-9]{12}$/); assert.equal(card.key.length, 43);
  const pub = calls[1].applicationServerKey, jwk = { kty: 'EC', crv: 'P-256', x: b64(pub.slice(1, 33), 'base64url'), y: b64(pub.slice(33), 'base64url') }, how = { name: 'ECDSA', hash: 'SHA-256' }, msg = new Uint8Array([1, 2, 3]);
  const secret = await crypto.subtle.importKey('jwk', { ...jwk, d: card.key }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']), open = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); assert.ok(await crypto.subtle.verify(how, open, await crypto.subtle.sign(how, secret, msg), msg));
});
test('every file is kept for use without signal, and no home address is in here', () => {
  const kept = eval(/FILES = (\[[^\]]+\])/.exec(read('sw.js'))[1]).map(f => f === './' ? 'index.html' : f), have = fs.readdirSync(HERE, { recursive: true }).filter(f => /\.(js|css|html|json)$/.test(f) && !/^tests|^sw\.js/.test(f));
  for (const f of have) assert.ok(kept.includes(f), `${f} is missing from sw.js`); for (const f of kept) assert.ok(fs.existsSync(path.join(HERE, f)), f);
  for (const f of have) for (const ip of read(f).match(/\b(?:192\.168|10\.\d+|172\.(?:1[6-9]|2\d|3[01]))\.\d+\.\d+/g) || []) assert.equal(ip, '192.168.1.20', `${f}: ${ip}`); // the made-up example
});
