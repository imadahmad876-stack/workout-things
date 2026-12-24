/* Prayer notifications. An Adhan Hub at home sends them; this only makes the phone ready to receive them. */
const text = bytes => { let s = ''; for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const bytes = t => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

export const possible = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
export const refused = () => possible() && Notification.permission === 'denied';

/** A key pair only this phone and its hub know. The phone accepts messages signed with it and no others. */
export async function newKeys() {
  const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
  return { pub: text(await crypto.subtle.exportKey('raw', k.publicKey)), key: (await crypto.subtle.exportKey('jwk', k.privateKey)).d, id: 'phone-' + text(crypto.getRandomValues(new Uint8Array(9))).toLowerCase().replace(/[^a-z0-9]/g, '0') };
}

/** Call from a tap. Asks for permission and gives back what the hub needs to know, or null if the answer was no. */
export async function turnOn(keys, name) {
  if (await Notification.requestPermission() !== 'granted') return null;
  const reg = await navigator.serviceWorker.ready, old = await reg.pushManager.getSubscription(); if (old) await old.unsubscribe(); // it may belong to earlier keys
  const s = (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(keys.pub) })), j = s.toJSON();
  return text(new TextEncoder().encode(JSON.stringify({ id: keys.id, name, endpoint: s.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, key: keys.key, site: new URL('./', location.href).href })));
}
export async function isOn() { if (!possible() || Notification.permission !== 'granted') return false; const reg = await navigator.serviceWorker.getRegistration(); return !!(reg && await reg.pushManager.getSubscription()); }
export async function turnOff() { const reg = await navigator.serviceWorker.getRegistration(), s = reg && await reg.pushManager.getSubscription(); if (s) await s.unsubscribe(); }
