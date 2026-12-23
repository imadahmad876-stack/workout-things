// Objectives that last between games, and the starting bonus each one unlocks. No drawing in here.
// Saved progress is tied to each id, so keep the ids when changing the wording or the numbers.
export const MILESTONES = [
  { id: 'boss1', name: 'Boss beater', goal: 'Beat your first boss', stat: 'bosses', need: 1, bonus: 'Start with 5 extra troops', short: '+5 troops', give: s => { s.troops += 5; } },
  { id: 'crates', name: 'Crate cracker', goal: 'Break 10 crates', stat: 'crates', need: 10, bonus: 'Start with a shield that soaks up 15 losses', short: 'Shield', give: s => { s.shield += 15; } },
  { id: 'stage3', name: 'Road warrior', goal: 'Reach stage 3', stat: 'best', need: 3, bonus: 'Start with an SMG', short: 'SMG', give: s => { s.weapon = Math.max(s.weapon, 1); } },
  { id: 'gates', name: 'Recruiter', goal: 'Recruit 250 troops from gates', stat: 'recruits', need: 250, bonus: 'Your first gate is worth +15', short: 'First gate +15', give: s => { s.firstGate = 15; } },
  { id: 'kills1', name: 'Crowd control', goal: 'Beat 750 enemies', stat: 'kills', need: 750, bonus: 'Start with 15% faster fire', short: 'Fire rate +15%', give: s => { s.rate += 0.15; } },
  { id: 'turned', name: 'Turn it around', goal: 'Shoot 5 red gates until they turn blue, then collect them', stat: 'turned', need: 5, bonus: 'Start with 25% more damage', short: 'Damage +25%', give: s => { s.damage += 0.25; } },
  { id: 'stage5', name: 'Halfway hero', goal: 'Reach stage 5', stat: 'best', need: 5, bonus: 'Start with a drone', short: 'Drone', give: s => { s.drones += 1; } },
  { id: 'squad', name: 'Full platoon', goal: 'Have 200 troops at once', stat: 'peak', need: 200, bonus: 'Start with 12 extra troops', short: '+12 troops', give: s => { s.troops += 12; } },
  { id: 'clean', name: 'Untouchable', goal: 'Beat a boss without losing a troop while it is on the road', stat: 'clean', need: 1, bonus: 'Once a game, 15 troops return when your squad is wiped out', short: 'Second chance', give: s => { s.chance = 1; } },
  { id: 'stage8', name: 'Long march', goal: 'Reach stage 8', stat: 'best', need: 8, bonus: 'Start with a shotgun', short: 'Shotgun', give: s => { s.weapon = Math.max(s.weapon, 2); } },
  { id: 'kills2', name: 'One-army army', goal: 'Beat 10,000 enemies', stat: 'kills', need: 10000, bonus: 'Start with 50% more damage', short: 'Damage +50%', give: s => { s.damage += 0.5; } },
  { id: 'stage10', name: 'As advertised', goal: 'Reach stage 10', stat: 'best', need: 10, bonus: 'Start with two drones', short: 'Two drones', give: s => { s.drones += 2; } },
  // Legends: very hard, one at a time in a slot of their own. Each changes how the game is played (see `legend` in sim.js).
  { id: 'crossfire', legend: true, name: 'Everywhere at once', goal: 'Reach stage 12', stat: 'best', need: 12, short: 'Crossfire', bonus: 'Crossfire: wherever you stand, your squad also shoots down the other two lanes' },
  { id: 'magnet', legend: true, name: 'Whole battalion', goal: 'Have 1,500 troops at once', stat: 'peak', need: 1500, short: 'Magnet', bonus: 'Magnet: blue gates come to you from any lane, and red gates never touch you' },
  { id: 'turncoats', legend: true, name: 'Living legend', goal: 'Beat 25,000 enemies', stat: 'kills', need: 25000, short: 'Turncoats', bonus: 'Turncoats: every 10th enemy you beat switches sides and joins your squad' },
  { id: 'tank', legend: true, name: 'Boss hunter', goal: 'Beat 40 bosses', stat: 'bosses', need: 40, short: 'Tank', bonus: 'Tank: it rolls with you, shells any lane by itself and takes three quarters of every loss' },
  { id: 'hole', legend: true, name: 'Perfect storm', goal: 'Beat 8 bosses in a row in one game without losing a troop while they are on the road', stat: 'streak', need: 8, short: 'Black hole', bonus: 'Black hole: every 12 seconds one opens on the road and swallows the horde and drags bosses back' },
  { id: 'titan', legend: true, name: 'Titanfall', goal: 'Reach stage 18', stat: 'best', need: 18, short: 'Titan', bonus: 'Titan: a giant robot holds the enemy lane and takes the boulders for you. Knock it down and it gets up again' },
];
export const byId = Object.fromEntries(MILESTONES.map(m => [m.id, m]));
export const SLOTS = [0, 4, 8]; // milestones needed for each bonus slot
export const slots = done => { const n = done.filter(id => !byId[id].legend).length; return SLOTS.filter(k => n >= k).length; };
export const start = kit => { const s = { troops: 5, weapon: 0, damage: 1, rate: 1, drones: 0, shield: 0, chance: 0, firstGate: 0, legend: '' }; for (const id of kit) if (byId[id]?.legend) s.legend = id; else byId[id]?.give(s); return s; };

// Keeps the running totals. `kept` is the saved record; it gains stats, done and kit.
export class Tracker {
  constructor(kept) {
    const old = kept.stats || {}; this.kept = kept;
    kept.stats = { bosses: Math.max(0, (kept.best || 0) - 1), crates: 0, recruits: 0, kills: 0, turned: 0, peak: 0, clean: 0, streak: 0, best: 0, ...old };
    kept.done = (kept.done || []).filter(id => byId[id]); kept.kit = (kept.kit || []).filter(id => kept.done.includes(id)); kept.legend = kept.done.includes(kept.legend) ? kept.legend : '';
    kept.stats.best = Math.max(kept.stats.best, kept.best || 0); this.check();
  }
  begin(sim) { this.kills = sim.kills; this.clean = false; this.run = 0; }
  // Call after every step. Returns the milestones just reached.
  watch(events, sim) {
    const s = this.kept.stats;
    for (const e of events) {
      if (e.type === 'boss') this.clean = true;
      if (e.type === 'lost') this.clean = false;
      if (e.type === 'bosskill') { s.bosses++; if (this.clean) { s.clean++; s.streak = Math.max(s.streak, ++this.run); } else this.run = 0; this.clean = false; }
      if (e.type === 'unlock') s.crates++;
      if (e.type === 'gain' && e.gate) { s.recruits += e.n; if (e.turned) s.turned++; }
    }
    s.kills += sim.kills - this.kills; this.kills = sim.kills; s.peak = Math.max(s.peak, sim.troops); s.best = Math.max(s.best, sim.stage);
    return this.check();
  }
  check() {
    const k = this.kept, fresh = MILESTONES.filter(m => !k.done.includes(m.id) && k.stats[m.stat] >= m.need);
    for (const m of fresh) { k.done.push(m.id); if (m.legend) k.legend ||= m.id; else if (k.kit.length < slots(k.done)) k.kit.push(m.id); }
    return fresh;
  }
  // Bring a bonus or leave it. With every slot taken, the one chosen longest ago makes room.
  toggle(id) {
    const k = this.kept; if (!k.done.includes(id)) return;
    if (byId[id].legend) { k.legend = k.legend === id ? '' : id; return; }
    if (k.kit.includes(id)) k.kit = k.kit.filter(i => i !== id); else { k.kit.push(id); while (k.kit.length > slots(k.done)) k.kit.shift(); }
  }
  get all() { const k = this.kept; return k.legend ? [...k.kit, k.legend] : k.kit; }
  progress(m) { return Math.min(1, this.kept.stats[m.stat] / m.need); }
  next() { return MILESTONES.filter(m => !this.kept.done.includes(m.id)).sort((a, b) => this.progress(b) - this.progress(a))[0]; }
}
