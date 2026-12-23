// The rules of the game, with no drawing in here, so bots can play it in Node (see tests/balance.mjs).
// x runs left to right, z runs from far away (negative) to the squad's line at 0.
export const LANES = { troops: -3.3, enemy: 0, power: 3.3 };
export const FAR = -58, EDGE = 3.5, SHOWN = 70;

export const WEAPONS = [
  { name: 'Rifle', dmg: 1, rate: 3 },
  { name: 'SMG', dmg: 1, rate: 5 },
  { name: 'Shotgun', dmg: 0.85, rate: 3, pellets: 3 },
  { name: 'Minigun', dmg: 1.2, rate: 9 },
  { name: 'Rockets', dmg: 2.6, rate: 3.4, splash: 1.5 },
  { name: 'Laser', dmg: 2.3, rate: 7, pierce: true },
];
export const POWERS = {
  weapon: { name: 'New weapon', cost: 1.25 },
  damage: { name: 'Damage +25%', cost: 1 },
  rate: { name: 'Fire rate +15%', cost: 0.9 },
  drone: { name: 'Drone', cost: 1.15 },
  strike: { name: 'Airstrike', cost: 0.7 },
  freeze: { name: 'Freeze', cost: 0.7 },
  shield: { name: 'Shield', cost: 0.75 },
};
export const ENEMIES = {
  grunt: { hp: 3, speed: 4.6, r: 0.42, bite: 1, score: 10 },
  runner: { hp: 2.2, speed: 8, r: 0.38, bite: 1, score: 15 },
  brute: { hp: 24, speed: 3.3, r: 0.8, bite: 5, score: 60 },
};
export const BOSSES = [
  { name: 'Boulder Bill', kind: 'rocks', hp: 1 },
  { name: 'Mother Mob', kind: 'brood', hp: 0.9 },
  { name: 'Ram Jam', kind: 'charge', hp: 1.05 },
];
export const TUNE = { ramp: 1.29, foe: 1, boss: 200, crate: 130, gate: 12, stage: 42 };
// Health follows the way a good player's firepower grows (measured with the bots), then slowly pulls ahead of it.
export const toughness = h => (1 + 1.1 * h) ** 2.6 * TUNE.ramp ** h;

export const columns = n => Math.min(7, Math.max(1, Math.ceil(Math.sqrt(n * 1.1))));
export const halfWidth = n => (columns(Math.min(n, SHOWN)) - 1) * 0.23;
export function slot(i, n) {
  const c = columns(n), row = Math.floor(i / c), inRow = Math.min(c, n - row * c);
  return [((i % c) - (inRow - 1) / 2) * 0.46, row * 0.52];
}

export class Sim {
  constructor(start = {}, seed = (Math.random() * 2 ** 31) | 0) {
    this.seed = seed;
    Object.assign(this, { stage: 1, troops: 5, weapon: 0, damage: 1, rate: 1, drones: 0, score: 0, kills: 0, shield: 0, chance: 0, firstGate: 0, legend: '' }, start);
    this.x = 0; this.time = 0; this.over = false; this.events = [];
    this.enemies = []; this.bullets = []; this.gates = []; this.crates = []; this.rocks = [];
    this.freeze = 0; this.boss = null; this.bag = []; this.id = 0;
    this.shot = 0; this.turn = 0; this.droneT = 0; this.peak = this.troops;
    this.firstCrate = this.stage === 1;
    this.beaten = 0; this.shellT = 2; this.holeT = 5; this.hole = null; this.crossed = 0;
    this.titan = this.legend === 'titan' ? { x: 0, z: -9, hp: 1, down: 0, punch: 0, flash: 0 } : null;
    this.begin();
  }
  rnd() { let t = (this.seed = (this.seed + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }
  pick(a) { return a[Math.floor(this.rnd() * a.length)]; }
  emit(type, d = {}) { this.events.push({ type, ...d }); }
  begin() {
    this.t = 0; this.bossDue = true; this.nextWave = this.stage === 1 ? 0.2 : 2; this.nextGate = this.stage === 1 ? 0.2 : 1.5; this.nextCrate = 3; this.gateNo = 0;
    this.emit('stage', { stage: this.stage });
  }
  // What a player keeps when they retry this stage.
  save() { const { stage, troops, weapon, damage, rate, drones, score, kills, chance, legend } = this; return { stage, troops, weapon, damage, rate, drones, score, kills, chance, legend }; }
  get hard() { return this.stage - 1 + Math.min(1, this.t / TUNE.stage) * (this.stage === 1 ? 0.55 : 0.8); }
  get scale() { return toughness(this.hard); }
  get dps() { const w = WEAPONS[this.weapon]; return this.troops * w.dmg * w.rate * (w.pellets || 1) * this.damage * this.rate; }

  spawnEnemy(kind, x, z) {
    const k = ENEMIES[kind], hp = k.hp * this.scale * TUNE.foe;
    this.enemies.push({ id: ++this.id, kind, x, z, hp, max: hp, r: k.r, speed: k.speed * (0.92 + this.rnd() * 0.16), bite: k.bite + (kind === 'brute' ? (this.stage - 1) * 3 : Math.round((this.stage - 1) * 0.5)), aim: (this.rnd() - 0.5) * 1.2, phase: this.rnd() * 6, flash: 0 });
  }
  wave() {
    const s = this.stage, n = Math.round((this.boss ? 0.5 : 1) * Math.min(34, 2 + s * 3 + this.t / 8)), roll = this.rnd();
    const kind = s > 1 && roll < 0.25 ? 'runner' : 'grunt', cols = this.pick([3, 4, 5]);
    for (let i = 0; i < n; i++) this.spawnEnemy(kind, ((i % cols) - (cols - 1) / 2) * 0.62 + (this.rnd() - 0.5) * 0.3, FAR - Math.floor(i / cols) * 1.1 - this.rnd() * 0.5);
    if (this.t > 16 && this.rnd() < 0.3 + s * 0.04) this.spawnEnemy('brute', (this.rnd() - 0.5) * 1.6, FAR - 4);
    this.nextWave = Math.max(2.1, 3.3 - s * 0.1) + this.rnd() * 0.8;
  }
  gate() {
    const s = this.stage, k = 1 + (s - 1) * 0.5, roll = this.rnd(); this.gateNo++;
    let v = roll < 0.36 ? k : roll < 0.68 ? 5 * k : roll < 0.75 ? 10 * k : -8 * k;
    if (s === 1 && this.gateNo < 5) v = [0, 1, 5, 1, -4][this.gateNo];
    if (this.firstGate) { v = this.firstGate; this.firstGate = 0; }
    v = Math.round(v);
    this.gates.push({ id: ++this.id, z: s === 1 && this.gateNo === 1 ? -34 : FAR, value: v, start: v, charge: 0, need: TUNE.gate * this.scale, cap: Math.round(v + 1 + 3 * k), flash: 0 });
    this.nextGate = 6 + this.rnd() * 2;
  }
  crate() {
    let p;
    if (this.firstCrate) { p = 'weapon'; this.firstCrate = false; }
    else {
      if (!this.bag.length) this.bag = ['weapon', 'weapon', 'damage', 'damage', 'rate', 'drone', 'strike', 'freeze', 'shield'].sort(() => this.rnd() - 0.5);
      p = this.bag.pop();
      if (p === 'weapon' && this.weapon >= WEAPONS.length - 1) p = 'damage';
      if (p === 'drone' && this.drones >= 3) p = 'rate';
    }
    const hp = Math.round(TUNE.crate * this.scale * POWERS[p].cost * (this.stage === 1 && this.t < 5 ? 0.35 : 1));
    this.crates.push({ id: ++this.id, z: FAR + 6, hp, max: hp, power: p, flash: 0 });
    this.nextCrate = 14 + this.rnd() * 3;
  }
  spawnBoss() {
    const b = BOSSES[(this.stage - 1) % 3], hp = TUNE.boss * b.hp * toughness(this.stage - 0.2) * (this.stage === 1 ? 0.6 : 1);
    this.boss = { id: ++this.id, boss: true, name: b.name, kind: b.kind, look: (this.stage - 1) % 3, x: 0, z: FAR + 4, hp, max: hp, r: 1.35, speed: 1.75, act: 4, dash: 0, slam: 0.8, swing: 0, phase: 0, flash: 0 };
    this.bossDue = false; this.enemies.push(this.boss); this.emit('boss', { name: b.name });
  }

  lose(n, x = this.x, z = 0) {
    if (this.legend === 'tank') n = Math.ceil(n / 4);
    n = Math.min(this.troops, Math.round(n)); if (n <= 0) return;
    const held = Math.min(this.shield, n); this.shield -= held; n -= held;
    if (held) this.emit('block', { x, z });
    if (!n) return;
    this.troops -= n; this.emit('lost', { n, x, z });
    if (this.troops <= 0 && this.chance) {
      this.chance = 0; this.troops = 15; this.shield = 10; this.emit('chance');
      for (const e of this.enemies) if (!e.boss && !e.dead && e.z > -14) this.hurt(e, e.hp + 1); // room to breathe
    }
    if (this.troops <= 0) { this.over = true; this.emit('over'); }
  }
  hurt(e, d) {
    if (e.dead) return 0;
    const took = Math.min(e.hp, d); e.hp -= d; e.flash = 1;
    if (e.hp <= 0.001) {
      e.dead = true; this.kills++;
      this.score += e.boss ? 1000 * this.stage : ENEMIES[e.kind].score;
      if (e.boss) this.win(e); else {
        this.emit('kill', { x: e.x, z: e.z, kind: e.kind });
        if (this.legend === 'turncoats' && ++this.beaten % 10 === 0) this.join(1 + Math.floor((this.stage - 1) / 2), e.x, e.z);
      }
    }
    return took;
  }
  win(b) {
    this.emit('bosskill', { x: b.x, z: b.z });
    for (const e of this.enemies) if (!e.dead) { e.dead = true; this.kills++; this.score += ENEMIES[e.kind].score; this.emit('kill', { x: e.x, z: e.z, kind: e.kind }); }
    this.boss = null; this.rocks = [];
    const gift = 5 + this.stage * 3; this.join(gift, b.x, b.z);
    this.stage++; this.begin();
  }
  join(n, x, z, more) { this.troops += n; this.peak = Math.max(this.peak, this.troops); this.emit('gain', { n, x, z, ...more }); }
  unlock(p, z) {
    let label = POWERS[p].name;
    if (p === 'weapon') {
      this.weapon++; label = WEAPONS[this.weapon].name;
      if (this.weapon === WEAPONS.length - 1) for (const c of this.crates) if (c.power === 'weapon') c.power = 'damage'; // nothing better left to unlock
    }
    if (p === 'damage') this.damage += 0.25;
    if (p === 'rate') this.rate = Math.min(2.2, this.rate + 0.15);
    if (p === 'drone') this.drones++;
    if (p === 'freeze') this.freeze = 6;
    if (p === 'shield') this.shield += 8 + this.stage * 6;
    this.emit('unlock', { power: p, label, x: LANES.power, z });
    if (p === 'strike') for (const e of [...this.enemies]) if (e.z > FAR) this.hurt(e, e.boss ? e.max * 0.18 : e.hp + 1);
  }

  fire(dt) {
    const w = WEAPONS[this.weapon], rate = w.rate * this.rate, n = Math.max(1, Math.min(this.troops, Math.floor(110 / rate / (w.pellets || 1))));
    this.shot += dt * rate * n;
    const shown = Math.min(this.troops, SHOWN), cols = columns(shown), front = Math.min(shown, cols * 3);
    while (this.shot >= 1) {
      this.shot--; const [sx] = slot((this.turn = (this.turn + 1 + (cols >> 1)) % front), shown), d = this.troops / n * w.dmg * this.damage, k = w.pellets || 1;
      for (let i = 0; i < k; i++) this.bullets.push({ x: this.x + sx, z: -0.6 - this.rnd() * 0.7, vx: k > 1 ? (i - 1) * 1.3 : 0, d, splash: w.splash, pierce: w.pierce, seen: w.pierce ? new Set() : null });
      if (this.legend === 'crossfire') { // each shot has a twin, taking turns between the other two lanes
        const here = this.x < -1.65 ? 0 : this.x > 1.65 ? 2 : 1, other = [0, 1, 2].filter(i => i !== here)[this.crossed++ % 2];
        this.bullets.push({ x: (other - 1) * 3.3 + Math.max(-1.3, Math.min(1.3, sx)), z: -1.2, vx: 0, d: d * k * 0.8, splash: w.splash, pierce: w.pierce, seen: w.pierce ? new Set() : null });
      }
      this.emit('shot', { x: this.x + sx });
    }
  }
  fly(dt) {
    const v = 46 * dt;
    for (const b of this.bullets) {
      const from = b.z; b.z -= v; b.x += b.vx * dt;
      if (b.z < FAR + 6) { b.dead = true; continue; }
      if (b.x < -1.7) { // the front gate takes the shot and grows
        const g = this.gates.filter(g => g.z <= from + 0.5 && g.z >= b.z && g.value < g.cap).sort((a, c) => c.z - a.z)[0];
        if (g) { b.dead = true; g.flash = 1; g.charge += b.d; while (g.charge >= g.need && g.value < g.cap) { g.charge -= g.need; g.value++; if (!g.value) g.value = 1; } }
      } else if (b.x > 1.7) {
        const c = this.crates.filter(c => !c.dead && c.z + 0.9 >= b.z && c.z <= from && Math.abs(b.x - LANES.power) < 1.45).sort((a, c) => c.z - a.z)[0];
        if (c) {
          b.dead = true; c.hp -= b.d; c.flash = 1; this.emit('hit', { x: b.x, z: c.z + 1 });
          if (c.hp <= 0) { c.dead = true; this.score += 50; this.unlock(c.power, c.z); }
        }
      }
      if (b.dead) continue;
      const hits = this.enemies.filter(e => !e.dead && e.z + e.r >= b.z && e.z - e.r <= from && Math.abs(e.x - b.x) < e.r + 0.1 && !b.seen?.has(e.id)).sort((a, c) => c.z - a.z);
      for (const e of hits) {
        this.emit('hit', { x: b.x, z: e.z + e.r });
        if (b.splash) { for (const o of this.enemies) if (o !== e && !o.dead && Math.hypot(o.x - e.x, o.z - e.z) < b.splash + o.r) this.hurt(o, b.d * 0.5); this.emit('boom', { x: b.x, z: e.z }); }
        if (b.pierce) { b.seen.add(e.id); this.hurt(e, b.d); continue; }
        b.d -= this.hurt(e, b.d); if (b.d <= 0.01) { b.dead = true; break; } // what is left of a shot carries on to the next one
      }
    }
  }
  bossMove(b, dt, slow) {
    b.phase += dt * slow; b.swing = Math.max(0, b.swing - dt * 2.2); b.act -= dt * slow; b.dash = Math.max(0, b.dash - dt * slow);
    const held = this.titan && !this.titan.down && b.z <= -11.4, stop = held ? -11.4 : -2.4;
    if (b.z < stop) b.z = Math.min(stop, b.z + b.speed * (b.dash > 0 ? 5 : 1) * dt * slow);
    else if ((b.slam -= dt * slow) <= 0) { b.slam = 1.15; b.swing = 1; if (held) { this.hitTitan(0.07); this.emit('slam', { x: b.x, z: b.z + 1.5 }); return; } this.emit('slam', { x: b.x, z: b.z + 1.5 }); this.lose(Math.ceil(this.troops * 0.12) + 2, this.x, 0); }
    if (this.hole) b.z = Math.max(FAR + 4, b.z - (2.6 + b.speed) * dt); // bosses are too heavy to swallow, but they are dragged back up the road
    if (b.z > -5) b.x += Math.sign(this.x - b.x) * Math.min(Math.abs(this.x - b.x), 2.4 * dt * slow);
    if (b.act <= 0) {
      b.swing = 1;
      if (b.kind === 'rocks') { b.act = 3.2; this.rocks.push({ id: ++this.id, x: this.x, z: 0, fx: b.x, fz: b.z, t: 0, T: 1.5 }); const r = this.rocks.at(-1); if (this.titan && !this.titan.down) { r.x = this.titan.x; r.z = this.titan.z; r.caught = true; } }
      if (b.kind === 'brood') { b.act = 3.4; for (let i = 0; i < 3 + this.stage; i++) this.spawnEnemy('runner', b.x + (this.rnd() - 0.5) * 2.4, b.z + 1 + this.rnd()); }
      if (b.kind === 'charge') { b.act = 5; b.dash = 0.8; this.emit('charge'); }
    }
  }
  hitTitan(share) {
    const t = this.titan; t.hp -= share; if (share > 0.02) t.flash = 1;
    if (t.hp <= 0) { t.down = 9; t.hp = 0; this.emit('fall', { x: t.x, z: t.z }); }
  }
  // The legends that act by themselves. Their strength follows the squad's, so they stay useful at any stage.
  power(dt) {
    if (this.legend === 'tank' && (this.shellT -= dt) <= 0) {
      let to = null; for (const e of this.enemies) if (!e.dead && e.z > -44 && (!to || e.z > to.z)) to = e;
      if (to) { this.shellT = 1.7; const { x, z } = to, d = this.dps * 2.2; this.emit('shell', { x, z }); for (const e of [...this.enemies]) if (Math.hypot(e.x - x, e.z - z) < 3.4 + e.r) this.hurt(e, d); }
    }
    if (this.legend === 'hole') {
      if (!this.hole && (this.holeT -= dt) <= 0 && this.enemies.some(e => e.z > -40)) { this.hole = { x: 0, z: -20, t: 0, T: 3.4 }; this.holeT = 12; this.emit('hole'); }
      const h = this.hole;
      if (h && (h.t += dt) > h.T) {
        this.hole = null; this.emit('implode', { x: h.x, z: h.z });
        for (const e of [...this.enemies]) if (Math.hypot(e.x - h.x, e.z - h.z) < 3.5 + e.r) this.hurt(e, e.boss ? e.max * 0.15 : e.hp + 1);
      }
    }
    const t = this.titan; if (!t) return;
    t.flash = Math.max(0, t.flash - dt * 6);
    if (t.down) { if ((t.down -= dt) <= 0) { t.down = 0; t.hp = 1; this.emit('rise', { x: t.x, z: t.z }); } return; }
    t.punch -= dt; const near = this.enemies.filter(e => !e.dead && e.z > t.z - 4.6 && e.z < t.z + 1);
    if (near.length && t.punch <= 0) { t.punch = 0.8; this.emit('punch', { x: t.x, z: t.z - 2 }); for (const e of near) this.hurt(e, this.dps * 0.9); }
  }
  step(dt, target) {
    this.events = []; if (this.over) return this.events;
    this.time += dt; this.t += dt; this.freeze = Math.max(0, this.freeze - dt);
    const go = Math.max(-EDGE, Math.min(EDGE, target)) - this.x; this.x += Math.sign(go) * Math.min(Math.abs(go), 17 * dt);

    if (this.t > TUNE.stage && this.bossDue) this.spawnBoss();
    if ((this.nextWave -= dt) <= 0) this.wave();
    if ((this.nextGate -= dt) <= 0) this.gate();
    if ((this.nextCrate -= dt) <= 0) this.crate();

    this.fire(dt); this.fly(dt);
    if (this.drones && (this.droneT -= dt) <= 0) {
      this.droneT = 0.3; let best = null; for (const e of this.enemies) if (!e.dead && e.z > -38 && (!best || e.z > best.z)) best = e;
      if (best) { this.emit('zap', { x: best.x, z: best.z }); let d = this.dps * 0.13 * this.drones * 0.3; this.hurt(best, d); }
    }

    this.power(dt);
    const slow = this.freeze > 0 ? 0.12 : 1, reach = halfWidth(this.troops) + 0.35;
    for (const e of [...this.enemies]) {
      e.flash = Math.max(0, e.flash - dt * 9); if (e.dead) continue;
      if (e.boss) { this.bossMove(e, dt, slow); continue; }
      e.phase += dt * e.speed * 2.2 * slow; const s = e.speed * dt * slow, h = this.hole;
      if (h && Math.abs(e.z - h.z) < 17) { const gx = h.x - e.x, gz = h.z - e.z, far = Math.hypot(gx, gz), go = Math.min(far, 13 * dt); if (far > 0.01) { e.x += gx / far * go; e.z += gz / far * go; } continue; }
      if (this.titan && !this.titan.down && e.z <= -10.3 && e.z + s > -10.3) { this.hitTitan(dt * e.bite * 0.0012 / (1 + this.stage * 0.12)); continue; }
      if (e.z < -0.7) e.z += s;
      if (e.z > -3.2) { const gap = this.x + e.aim * reach - e.x; e.x += Math.sign(gap) * Math.min(Math.abs(gap), s * 1.1); }
      if (e.z > -0.8 && Math.abs(e.x - this.x) < reach + e.r) { e.dead = true; this.emit('kill', { x: e.x, z: e.z, kind: e.kind }); this.lose(e.bite, e.x, e.z); }
    }
    for (const g of this.gates) {
      g.z += 5.4 * dt; g.flash = Math.max(0, g.flash - dt * 8);
      if (!g.used && g.z > -0.3) {
        g.used = true;
        const pull = this.legend === 'magnet';
        if (pull ? g.value > 0 : Math.abs(this.x - LANES.troops) < 1.55) { g.taken = true; if (g.value > 0) this.join(g.value, pull ? this.x : LANES.troops, 0, { gate: true, turned: g.start < 0 }); else this.lose(-g.value, LANES.troops, 0); }
      }
      if (g.taken || g.z > 9) g.dead = true;
    }
    for (const c of this.crates) {
      c.z += 3.5 * dt; c.flash = Math.max(0, c.flash - dt * 8);
      if (!c.used && !c.dead && c.z > -1) { if (c.z > 1.5) c.used = true; else if (Math.abs(this.x - LANES.power) < 1.5) { c.dead = true; this.emit('crash', { x: LANES.power, z: 0 }); this.lose(Math.ceil(this.troops * 0.25) + 1, LANES.power, 0); } }
      if (c.z > 9) c.dead = true;
    }
    for (const r of this.rocks) if ((r.t += dt) > r.T) { r.dead = true; this.emit('rock', { x: r.x, z: r.z }); if (r.caught) { if (!this.titan.down) this.hitTitan(0.05); } else if (Math.abs(this.x - r.x) < 1.7) this.lose(Math.ceil(this.troops * 0.2) + 2, r.x, 0); }
    for (const k of ['enemies', 'bullets', 'gates', 'crates', 'rocks']) if (this[k].some(o => o.dead)) this[k] = this[k].filter(o => !o.dead);
    return this.events;
  }
}
