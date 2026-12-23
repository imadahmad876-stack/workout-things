// Every sound is made on the spot, so there are no audio files to load.
let ac, out, noise, last = {}; export const sound = { on: true };
export function wake() {
  try {
    if (!ac) {
      ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const g = ac.createGain(); g.gain.value = 0.5; out.connect(g).connect(ac.destination);
      noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ac.state !== 'running') ac.resume()?.catch?.(() => {});
  } catch { ac = null; }
}
const ready = (k, gap) => { if (!ac || !sound.on || ac.state !== 'running') return false; const t = ac.currentTime; if (t - (last[k] ?? -9) < gap) return false; last[k] = t; return true; };
function tone(f, to, len, vol, type = 'square', wait = 0) {
  const t = ac.currentTime + wait, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len);
}
function hiss(freq, len, vol, type = 'bandpass', wait = 0) {
  const t = ac.currentTime + wait, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type; f.frequency.setValueAtTime(freq, t); f.frequency.exponentialRampToValueAtTime(freq / 4, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + len); s.connect(f).connect(g).connect(out); s.start(t, Math.random() * 0.5); s.stop(t + len);
}
const S = {
  shot: [0.075, () => { hiss(2600, 0.05, 0.13); tone(420, 160, 0.04, 0.035); }],
  zap: [0.2, () => tone(1500, 500, 0.08, 0.04, 'sawtooth')],
  kill: [0.045, () => tone(260 + Math.random() * 160, 90, 0.09, 0.1, 'triangle')],
  gain: [0.05, () => [523, 659, 784].forEach((f, i) => tone(f, f, 0.12, 0.13, 'triangle', i * 0.055))],
  lost: [0.12, () => tone(210, 70, 0.18, 0.16, 'sawtooth')],
  block: [0.1, () => tone(900, 600, 0.12, 0.1, 'sine')],
  unlock: [0.1, () => { hiss(900, 0.3, 0.45); [392, 523, 659, 1047].forEach((f, i) => tone(f, f, 0.2, 0.13, 'square', 0.06 + i * 0.07)); }],
  strike: [0.1, () => [0, 0.09, 0.2, 0.3].forEach(w => hiss(420, 0.5, 0.7, 'lowpass', w))],
  boom: [0.09, () => hiss(500, 0.25, 0.3, 'lowpass')],
  rock: [0.1, () => { hiss(300, 0.4, 0.8, 'lowpass'); tone(90, 35, 0.3, 0.3, 'sine'); }],
  boss: [0.5, () => [0, 0.32, 0.64].forEach(w => tone(110, 82, 0.28, 0.25, 'sawtooth', w))],
  charge: [0.3, () => tone(80, 260, 0.6, 0.2, 'sawtooth')],
  bosskill: [0.3, () => { hiss(500, 0.9, 0.9, 'lowpass'); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, f, 0.28, 0.14, 'square', 0.15 + i * 0.1)); }],
  over: [0.5, () => [392, 330, 262, 196].forEach((f, i) => tone(f, f * 0.97, 0.32, 0.18, 'triangle', i * 0.2))],
};
S.hole = [0.5, () => { tone(60, 240, 3, 0.2, 'sawtooth'); hiss(300, 2.5, 0.25, 'lowpass'); }];
S.medal = [0.2, () => [659, 784, 988, 1319].forEach((f, i) => tone(f, f, 0.3, 0.12, 'triangle', i * 0.09))];
Object.assign(S, { chance: S.unlock, shell: S.boom, punch: S.boom, fall: S.rock, rise: S.unlock, implode: S.strike, slam: S.rock, crash: S.rock });
export const play = k => { const s = S[k]; if (s && ready(k, s[0])) s[1](); };
