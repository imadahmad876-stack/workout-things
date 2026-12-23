import { Sim, EDGE, TUNE, WEAPONS } from './sim.js';
import { Bot } from './bot.js';
import { View } from './view.js';
import { MILESTONES, Tracker, byId, slots, SLOTS, start as startWith } from './milestones.js';
import { sound, wake, play } from './sound.js';

const $ = id => document.getElementById(id), KEY = 'as-advertised', calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
let kept = { best: 0, score: 0, sound: true, played: false, point: null };
try { kept = { ...kept, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch {}
const keep = () => { try { localStorage.setItem(KEY, JSON.stringify(kept)); } catch {} };
sound.on = kept.sound;
const goals = new Tracker(kept); keep();

let view; try { view = new View($('world'), $('flat')); } catch (e) { console.error(e); $('home').hidden = true; $('nogl').hidden = false; throw e; }
let mode = 'home', sim, bot = new Bot(0.35), goal = 0, names = 0, note = 0, endWait = 0, earned = [], medals = [], medalT = 0;
let peeked = false;
// Shows a legend at work, so there is something to aim for.
function peek(id) { peeked = true; sim = new Sim({ stage: 6, troops: 160, weapon: 3, damage: 1.5, legend: id }); sim.t = 22; sim.holeT = 6; sim.nextWave = 0; bot = new Bot(0.35); view.reset(); view.theme(6); $('peekName').textContent = byId[id].short; $('peekGoal').textContent = byId[id].goal; show('peek'); }
const demo = () => { sim = new Sim({ troops: 24, weapon: 1, stage: 1 + Math.floor(Math.random() * 3) }); sim.t = 14; bot = new Bot(0.35); view.reset(); view.theme(sim.stage); sim.events = []; };

function show(m) {
  mode = m; for (const id of ['home', 'pause', 'end', 'goals', 'peek']) $(id).hidden = id !== m; $('hud').hidden = m === 'home' || m === 'goals' || m === 'peek'; $('stop').hidden = m !== 'play';
  if (m === 'home') { demo(); $('best').textContent = kept.best ? `Best: stage ${kept.best}, ${kept.score.toLocaleString()} points` : ''; $('again').hidden = !(kept.point?.stage > 1); if (kept.point) $('again').textContent = `Continue from stage ${kept.point.stage}`; }
  if (m === 'home') { $('open').textContent = `Milestones ${kept.done.length}/${MILESTONES.length}`; $('kit').hidden = !goals.all.length; $('kit').textContent = 'New game starts with: ' + goals.all.map(id => byId[id].short).join(', '); }
  if (m === 'goals') { list(); if (!peeked) $('list').scrollTop = 0; peeked = false; }
  const first = { goals: 'back', peek: 'peekBack', home: $('again').hidden ? 'go' : 'again', pause: 'resume', end: 'retry' }[m]; if (first) $(first).focus({ preventScroll: true });
}
function run(from) {
  wake(); sim = new Sim(from || startWith(goals.all)); goals.begin(sim); earned = []; medals = []; medalT = 0; $('medal').hidden = true; goal = 0; view.reset(); view.theme(sim.stage); names = sim.stage === 1 ? 7 : 0; held = null; keys.clear(); show('play');
  if (!kept.played) { $('hint').hidden = false; kept.played = true; keep(); }
  say(`Stage ${sim.stage}`, 'Clear the road'); sim.events = [];
}
function say(big, small = '', bad = false) { $('note').className = bad ? 'bad' : ''; $('note').innerHTML = '<b></b><span></span>'; $('note').firstChild.textContent = big; $('note').lastChild.textContent = small; $('note').hidden = false; note = 2; }
const POWER_NOTE = { weapon: 'Weapon unlocked', damage: 'Every shot hits harder', rate: 'Everyone shoots faster', drone: 'It guards the enemy lane for you', strike: 'The road is clear', freeze: 'Enemies frozen for 6 seconds', shield: 'Soaks up your next losses' };

// The milestones screen: what is done, how far along the rest is, and which bonuses come along.
function list() {
  const open = slots(kept.done), left = SLOTS[open];
  $('slots').textContent = `${kept.kit.length} of ${open} bonus ${open === 1 ? 'slot' : 'slots'} used.` + (left ? ` Next slot at ${left} milestones.` : '');
  $('list').innerHTML = MILESTONES.map((m, i) => {
    const done = kept.done.includes(m.id), on = goals.all.includes(m.id), have = Math.min(m.need, kept.stats[m.stat]);
    const title = m.legend && !MILESTONES[i - 1].legend ? '<li class="title"><h3>Legends</h3><p>Hard to earn, and each one changes how the game plays. They have a slot of their own, one at a time.</p></li>' : '';
    return title + `<li class="${m.legend ? 'legend' : ''}"><h3>${m.name}</h3><p>${m.goal}</p>${done ? '' : `<div class="meter"><i style="width:${have / m.need * 100}%"></i></div><small>${have.toLocaleString()} of ${m.need.toLocaleString()}</small>`}<p class="bonus">${m.bonus}</p>${done ? `<button id="kit-${m.id}" data-id="${m.id}" aria-pressed="${on}">${on ? 'Bringing it' : 'Bring it'}</button>` : ''}${m.legend ? `<button class="see" id="see-${m.id}" data-see="${m.id}">See it in action</button>` : ''}</li>`;
  }).join('');
}
$('peekBack').onclick = () => show('goals');
$('list').onclick = e => { if (e.target.dataset?.see) return peek(e.target.dataset.see); const id = e.target.dataset?.id; if (!id) return; goals.toggle(id); keep(); list(); $('kit-' + id).focus({ preventScroll: true }); wake(); play('gain'); };
$('open').onclick = () => show('goals'); $('back').onclick = () => show('home');
function medal(dt) {
  if (medalT > 0 && (medalT -= dt) <= 0) $('medal').hidden = true;
  if (medalT <= 0 && medals.length) { const m = medals.shift(); $('medalName').textContent = m.name; $('medalBonus').textContent = (m.legend ? 'Legend unlocked: ' : 'Bonus unlocked: ') + m.short; $('medal').hidden = false; medalT = 2.6; play('medal'); }
}

function finish() {
  const s = sim, record = s.score > kept.score; kept.best = Math.max(kept.best, s.stage); kept.score = Math.max(kept.score, s.score); keep();
  $('endStage').textContent = `Stage ${s.stage}`; $('facts').innerHTML = [['Points', s.score], ['Enemies beaten', s.kills], ['Biggest squad', s.peak]].map(([a, b]) => `<div><dt>${a}</dt><dd>${b.toLocaleString()}</dd></div>`).join('');
  const next = goals.next(); $('earned').hidden = !earned.length; $('earned').textContent = `${earned.length === 1 ? 'Milestone' : 'Milestones'} reached: ${earned.map(m => m.name).join(', ')}`;
  $('next').hidden = !next; if (next) { $('nextName').textContent = next.goal; $('nextFill').style.width = goals.progress(next) * 100 + '%'; $('nextCount').textContent = `${Math.min(next.need, kept.stats[next.stat]).toLocaleString()} of ${next.need.toLocaleString()}`; }
  $('record').hidden = !record; $('retry').textContent = s.stage > 1 ? `Retry stage ${s.stage}` : 'Try again'; $('fresh').hidden = s.stage === 1; show('end');
}
// Retrying a stage brings back the squad you began it with, plus a few more each time, so nobody stays stuck.
function retry() { const p = kept.point; if (!p || p.stage < 2) return run(); p.troops = Math.ceil(p.troops * 1.15) + 3; keep(); run({ ...p }); }

function tell(events) {
  for (const e of events) {
    play(e.type === 'unlock' && e.power === 'strike' ? 'strike' : e.type);
    if (mode !== 'play') continue;
    if (e.type === 'stage') { kept.point = sim.save(); kept.best = Math.max(kept.best, sim.stage); keep(); say(`Stage ${e.stage}`, 'Boss down. Checkpoint saved'); }
    if (e.type === 'boss') say(e.name, { 'Boulder Bill': 'Dodge the red circles', 'Mother Mob': 'She calls in runners', 'Ram Jam': 'Watch for the charge' }[e.name], true);
    if (e.type === 'unlock') say(e.label, POWER_NOTE[e.power]);
    if (e.type === 'lost' && e.n > 2 || e.type === 'bosskill') { try { navigator.vibrate?.(e.type === 'lost' ? 30 : 120); } catch {} }
    if (e.type === 'chance') say('Second chance', '15 troops are back');
    if (e.type === 'over') endWait = 1.1;
  }
}
const set = (id, t) => { if ($(id).textContent !== t) $(id).textContent = t; };
function hud() {
  const b = sim.boss; set('stage', b ? b.name : `Stage ${sim.stage}`); set('score', sim.score.toLocaleString()); set('gun', WEAPONS[sim.weapon].name);
  $('bar').className = b ? 'boss' : ''; $('fill').style.transform = `scaleX(${b ? Math.max(0, b.hp / b.max) : Math.min(1, sim.t / TUNE.stage)})`;
}

// Drag anywhere: the squad moves as far as your thumb does.
let held = null; const pad = $('flat'), keys = new Set();
pad.addEventListener('pointerdown', e => { wake(); if (mode !== 'play') return; held = { id: e.pointerId, x: e.clientX, from: goal }; try { pad.setPointerCapture(e.pointerId); } catch {} });
pad.addEventListener('pointermove', e => { if (held?.id !== e.pointerId || mode !== 'play') return; const per = view.at(1, 0, 0)[0] - view.at(0, 0, 0)[0]; goal = held.from + (e.clientX - held.x) / per * 1.25; const c = Math.max(-EDGE, Math.min(EDGE, goal)); if (c !== goal) { goal = c; held.from = c; held.x = e.clientX; } if (Math.abs(e.clientX - held.x) > 12) $('hint').hidden = true; });
for (const t of ['pointerup', 'pointercancel']) pad.addEventListener(t, e => { if (held?.id === e.pointerId) held = null; });
for (const t of ['touchstart', 'touchmove', 'gesturestart']) pad.addEventListener(t, e => e.preventDefault(), { passive: false });
addEventListener('keydown', e => {
  if (['Escape', 'p', 'P'].includes(e.key)) { if (mode === 'play') show('pause'); else if (mode === 'pause') show('play'); return; }
  if (mode !== 'play') return; const k = e.key.toLowerCase();
  if (['arrowleft', 'arrowright', 'a', 'd'].includes(k)) { keys.add(k); $('hint').hidden = true; e.preventDefault(); } if ('123'.includes(k)) goal = (k - 2) * 3.3;
});
addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear());
$('go').onclick = $('fresh').onclick = () => run(); $('again').onclick = () => run({ ...kept.point }); $('retry').onclick = retry;
$('stop').onclick = () => { keep(); show('pause'); }; $('resume').onclick = () => { wake(); show('play'); }; for (const id of ['quit', 'leave']) $(id).onclick = () => show('home');
const speaker = () => { for (const b of document.querySelectorAll('.sound')) { b.textContent = sound.on ? 'Sound on' : 'Sound off'; b.setAttribute('aria-pressed', sound.on); } }; speaker();
for (const b of document.querySelectorAll('.sound')) b.onclick = () => { sound.on = kept.sound = !sound.on; keep(); speaker(); wake(); play('gain'); };
document.addEventListener('visibilitychange', () => { if (document.hidden) keep(); if (document.hidden && mode === 'play' && !sim.over) show('pause'); });
new ResizeObserver(() => view.size()).observe($('world')); addEventListener('orientationchange', () => setTimeout(() => view.size(), 250));

let last = 0, slow = 0, frames = 0;
function frame(now) {
  requestAnimationFrame(frame); const raw = (now - last) / 1000; last = now; const dt = Math.min(1 / 25, Math.max(0, raw));
  // Phones that struggle get fewer pixels rather than a jerky game.
  if (raw < 0.2 && mode !== 'pause') { slow += raw; if (++frames === 90) { if (slow / 90 > 0.0215 && view.quality > 1) { view.quality = Math.max(1, view.quality - 0.35); view.size(); } slow = frames = 0; } }
  const live = mode === 'play' || mode === 'home' || mode === 'peek';
  if (live && !sim.over) {
    if (mode !== 'play') goal = bot.aim(sim, dt); else { if (keys.has('arrowleft') || keys.has('a')) goal -= 13 * dt; if (keys.has('arrowright') || keys.has('d')) goal += 13 * dt; goal = Math.max(-EDGE, Math.min(EDGE, goal)); }
    const events = sim.step(dt, goal); view.react(events, sim); if (mode === 'play') { tell(events); const got = goals.watch(events, sim); if (got.length) { earned.push(...got); medals.push(...got); keep(); } } names -= dt;
  }
  if (mode === 'home' && sim.over) demo(); if (mode === 'peek' && sim.over) peek(sim.legend);
  if (mode === 'play') { hud(); medal(dt); if (note > 0 && (note -= dt) <= 0) $('note').hidden = true; if (sim.over && (endWait -= dt) <= 0) { $('note').hidden = true; finish(); } }
  view.draw(sim, mode === 'pause' || mode === 'goals' ? 0 : dt, { names: mode === 'play' ? names : 0, bare: mode === 'home' || mode === 'goals', calm });
}
show('home'); requestAnimationFrame(t => { last = t; frame(t); });
if (new URLSearchParams(location.search).has('test')) window.game = { get sim() { return sim; }, view, run, finish, get mode() { return mode; } };
// Keeps the game on the phone so it opens without signal. Only where it is installed from its own address.
if (window === top && 'serviceWorker' in navigator && document.querySelector('link[rel=manifest]')) navigator.serviceWorker.register('sw.js').catch(() => {});
