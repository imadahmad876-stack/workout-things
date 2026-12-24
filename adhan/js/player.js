/* One sound at a time, in one <audio> element: phones only let a page start sound by itself in an element that a tap has already used. */
const API = 'https://api.quran.com/api/v4/chapter_recitations/';
const HUSH = 'data:audio/wav;base64,UklGRkQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YSAAAACAgICAgICAgICAgICAgICAgICAgICAgICAgICAgICAgA==';

/** Addresses of all 114 chapters by one reciter. Fetched together, so the next chapter can start while the phone is locked. */
export async function chapters(reciter, get = fetch) {
  const r = await get(API + Number(reciter)); if (!r.ok) throw Error('Quran.com did not answer. Try again in a minute.');
  const links = {}; for (const f of (await r.json()).audio_files) if (f.audio_url && new URL(f.audio_url).protocol === 'https:') links[f.chapter_id] = f.audio_url;
  return links;
}

export class Player extends EventTarget {
  constructor(audio) {
    super(); this.audio = audio; this.now = null; this.kept = null; this.sleepAt = 0;
    const changed = () => this.dispatchEvent(new Event('change'));
    for (const e of ['play', 'pause', 'waiting', 'playing', 'durationchange']) audio.addEventListener(e, changed);
    audio.addEventListener('loadedmetadata', () => { if (this.seek > 0) audio.currentTime = this.seek; this.seek = 0; });
    audio.addEventListener('timeupdate', () => {
      const part = this.part; if (!part || this.seek) return;
      if (this.sleepAt && Date.now() >= this.sleepAt) { this.sleepAt = 0; audio.pause(); }
      else if (part.end && audio.currentTime >= part.end) this.next(true);
      this.dispatchEvent(new Event('time'));
    });
    audio.addEventListener('ended', () => this.part && this.next(true));
    audio.addEventListener('error', () => { if (!this.now) return; const name = this.part.title; this.stop(); this.dispatchEvent(new CustomEvent('failed', { detail: navigator.onLine === false ? 'Sound needs a signal.' : `“${name}” did not load. Try again, or choose another.` })); });
    const m = navigator.mediaSession; if (!m) return;
    const on = (k, f) => { try { m.setActionHandler(k, f); } catch (e) { /* this phone has no such button */ } };
    on('play', () => this.resume()); on('pause', () => audio.pause()); on('nexttrack', () => this.next()); on('previoustrack', () => this.back()); on('seekto', d => { audio.currentTime = d.seekTime; });
  }
  get part() { return this.now && this.now.list[this.now.at]; }
  get playing() { return !!this.now && !this.audio.paused; }
  /** list: [{ title, by, url, start, end }]. kind: what the page calls it. after(at) picks what follows, or null to stop. */
  play(kind, list, { at = 0, from = 0, after = i => i + 1, id = '' } = {}) { this.kept = null; this.now = { kind, list, at, after, id }; this.#load(from); }
  #load(from) {
    const p = this.part, a = this.audio; this.seek = from || p.start || 0; a.src = p.url; this.#begin();
    if (navigator.mediaSession && window.MediaMetadata) navigator.mediaSession.metadata = new MediaMetadata({ title: p.title, artist: p.by || '', artwork: [{ src: new URL('icons/icon-512.png', document.baseURI).href, sizes: '512x512', type: 'image/png' }] });
    this.dispatchEvent(new Event('change'));
  }
  #begin() { this.audio.play().catch(e => { if (e.name === 'NotAllowedError') this.dispatchEvent(new CustomEvent('failed', { detail: 'The phone held the sound back. Tap play.' })); }); }
  resume() { if (this.now) this.#begin(); }
  toggle() { this.playing ? this.audio.pause() : this.resume(); }
  next(byItself = false) {
    const n = this.now; if (!n) return; const to = byItself ? n.after(n.at) : n.at + 1;
    if (to != null && n.list[to]) { n.at = to; return this.#load(0); }
    if (this.kept) { const k = this.kept; this.kept = null; this.now = k.now; return this.#load(k.time); } // back to the Quran after the adhan
    this.stop();
  }
  back() { const n = this.now; if (!n) return; if (this.audio.currentTime < (this.part.start || 0) + 4 && n.at > 0) n.at--; this.#load(0); }
  stop() { this.now = this.kept = null; this.seek = 0; this.audio.pause(); this.audio.removeAttribute('src'); this.audio.load(); this.dispatchEvent(new Event('change')); }
  /** Plays over the Quran, which carries on afterwards. */
  interrupt(kind, list) { const k = this.playing && this.now.kind === 'quran' ? { now: this.now, time: this.audio.currentTime } : this.kept; this.play(kind, list); this.kept = k; }
  /** Call from a tap: lets this page start sound by itself later on. */
  unlock() { if (this.now) return Promise.resolve(); this.audio.src = HUSH; return this.audio.play().catch(() => {}); }
}
