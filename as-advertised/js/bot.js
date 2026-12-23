// Plays the game: behind the title screen, and in tests/balance.mjs.
import { LANES } from './sim.js';
export class Bot {
  constructor(delay = 0.3, slips = 0) { this.delay = delay; this.slips = slips; this.wait = 0; this.to = 0; }
  aim(s, dt) {
    if ((this.wait -= dt) > 0) return this.to; this.wait = this.delay;
    if (this.slips && s.rnd() < this.slips) return this.to = s.pick(Object.values(LANES));
    const rock = s.rocks.find(r => !r.caught && Math.abs(r.x - s.x) < 1.9 && r.T - r.t < 0.9);
    if (rock) return this.to = rock.x > 0 ? 0 : rock.x < 0 ? 0 : LANES.power;
    const gate = s.gates.find(g => !g.used && g.z > -5 - this.delay * 6), guard = s.titan && !s.titan.down, near = s.enemies.filter(e => e.z > (guard ? -9 : -20)).length, crate = s.crates.find(c => c.z > -42 && c.z < 1);
    if (gate && gate.value > 0) return this.to = LANES.troops;
    if (near > 2 || (s.boss && s.boss.z > (guard ? -13 : -24))) return this.to = LANES.enemy;
    if (crate && crate.z < -4 && crate.hp / s.dps < (-1 - crate.z) / 3.5) return this.to = LANES.power;
    const grow = s.gates.find(g => !g.used && g.z > -40 && g.value < g.cap);
    if (grow && s.enemies.length < 6) return this.to = LANES.troops;
    return this.to = LANES.enemy;
  }
}
