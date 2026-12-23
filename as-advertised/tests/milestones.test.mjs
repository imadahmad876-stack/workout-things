// node --test as-advertised/tests/milestones.test.mjs
import test from 'node:test'; import assert from 'node:assert';
import { Tracker, MILESTONES, start, slots } from '../js/milestones.js'; import { Sim } from '../js/sim.js'; import { Bot } from '../js/bot.js';
test('a save from before milestones gets credit for stages reached', () => { const k = { best: 5, score: 9 }; new Tracker(k); assert.deepEqual(k.done, ['boss1', 'stage3', 'stage5']); assert.deepEqual(k.kit, ['boss1']); });
test('slots open at 4 and 8, and a full kit swaps the oldest', () => { assert.deepEqual([0, 3, 4, 8].map(n => slots(MILESTONES.slice(0, n).map(m => m.id))), [1, 1, 2, 3]); const k = { best: 5 }, t = new Tracker(k); t.toggle('stage5'); assert.deepEqual(k.kit, ['stage5']); t.toggle('stage5'); assert.deepEqual(k.kit, []); t.toggle('kills2'); assert.deepEqual(k.kit, []); });
test('every bonus changes how a game starts', () => { for (const m of MILESTONES) { assert.notDeepEqual(start([m.id]), start([]), m.id); new Sim(start([m.id])); } const s = new Sim(start(['crates'])); assert.equal(s.shield, 15); });
test('second chance works once', () => { const s = new Sim(start(['clean'])); s.lose(99); assert(!s.over && s.troops === 15); s.shield = 0; s.lose(99); assert(s.over); });
test('first gate bonus', () => { const s = new Sim(start(['gates']), 1); s.step(0.25, 0); assert.equal(s.gates[0].value, 15); });
test('a clean boss kill counts, one with losses does not', () => { for (const [lost, want] of [[false, 1], [true, 0]]) { const k = {}, t = new Tracker(k), s = new Sim({}); t.begin(s); t.watch([{ type: 'boss' }], s); if (lost) t.watch([{ type: 'lost', n: 1 }], s); t.watch([{ type: 'bosskill' }], s); assert.equal(k.stats.clean, want); } });
test('totals over a real run match the game, and a retry does not count twice', () => {
  const k = {}, t = new Tracker(k), s = new Sim({}, 7919), b = new Bot(0.15); t.begin(s); while (!s.over && s.stage < 5 && s.time < 400) t.watch(s.step(1 / 40, b.aim(s, 1 / 40)), s);
  assert.equal(k.stats.kills, s.kills); assert.equal(k.stats.bosses, s.stage - 1); assert(k.stats.crates > 0 && k.stats.recruits > 0); console.log('after', Math.round(s.time), 's:', k.done.join(' '), JSON.stringify(k.stats));
  const again = new Sim(s.save()); t.begin(again); t.watch([], again); assert.equal(k.stats.kills, s.kills); });
test('legends have their own slot, survive a checkpoint, and work', () => {
  const k = { stats: { best: 20, kills: 25000, peak: 1500, bosses: 40, streak: 8 } }, t = new Tracker(k); assert.equal(k.legend, 'crossfire'); assert(!k.kit.includes('titan')); t.toggle('titan'); assert.equal(k.legend, 'titan'); assert.equal(k.kit.length, slots(k.done));
  const s = new Sim(start(t.all)); assert.equal(new Sim(s.save()).legend, 'titan'); assert(s.titan); s.hitTitan(1); assert(s.titan.down > 0); for (let i = 0; i < 400 && s.titan.down; i++) s.step(1 / 40, 0); assert.equal(s.titan.hp, 1); });
test('a clean streak starts over after a loss and with each game', () => { const k = {}, t = new Tracker(k), s = new Sim({}), boss = lost => t.watch([{ type: 'boss' }, ...(lost ? [{ type: 'lost', n: 1 }] : []), { type: 'bosskill' }], s); t.begin(s); boss(); boss(); boss(true); boss(); assert.equal(k.stats.streak, 2); t.begin(s); boss(); boss(); assert.equal(k.stats.streak, 2); boss(); assert.equal(k.stats.streak, 3); });
